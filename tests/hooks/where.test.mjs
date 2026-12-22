// Which folder and repository each command acts on, and whether it is adopted, in process.
// Covers AE25 to AE27 of docs/initiatives/hooks/spec.md.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readCommand } from "../../plugins/team-os/lib/shell.mjs";
import { joinPath, samePath, repoOf, adoptionOf, placeEach } from "../../plugins/team-os/lib/where.mjs";
import { fakeIo, BLOCK } from "./helpers.mjs";

const io = fakeIo({
  "C:/work/repo/.git/": "",
  "C:/work/repo/AGENTS.md": `# Repo\n\n${BLOCK}\n`,
  "C:/work/repo/src/a.ts": "",
  "C:/work/repo/tests/tmp/t/.git/": "",
  "C:/work/repo/wt/.git": "gitdir: C:/work/repo/.git/worktrees/wt\n",
  "C:/work/repo/wt/AGENTS.md": `${BLOCK}\n`,
  "C:/work/plain/.git/": "",
  "C:/work/plain/AGENTS.md": "# No block here\n",
  "C:/work/fenced/.git/": "",
  "C:/work/fenced/AGENTS.md": "```\n<!-- team-os:begin -->\n```\n",
  "C:/work/open/.git/": "",
  "C:/work/open/AGENTS.md": "<!-- team-os:begin -->\nno end\n",
  "C:/work/broken/.git/": "",
  "C:/work/broken/AGENTS.md/": "",
  "/home/a/r/.git/": "",
  "/home/a/r/AGENTS.md": `${BLOCK}\n`,
});

const place = async (text, start, shell = "bash") => (await placeEach(readCommand(text, shell).steps, start, io)).map((p) => ({ argv: p.run.argv.join(" "), places: p.places.map((x) => `${x.folder ?? "?"}|${x.repo ?? "-"}|${x.adoption}`) }));

test("paths: Windows form, Git Bash form, and POSIX", () => {
  assert.equal(joinPath("C:\\work\\repo", "src"), "C:/work/repo/src");
  assert.equal(joinPath("C:/work/repo", "/c/work/plain"), "C:/work/plain");
  assert.equal(joinPath("C:/work/repo", "/cygdrive/c/work/plain"), "C:/work/plain");
  assert.equal(joinPath("C:/work/repo", "..\\plain"), "C:/work/plain");
  assert.equal(joinPath("C:/work/repo", "D:\\x"), "D:/x");
  assert.equal(joinPath("/home/a", "r/../r/./s"), "/home/a/r/s");
  assert.equal(joinPath("/home/a", "/c/x"), "/c/x");
  assert.equal(joinPath("/home/a", "~"), null);
  assert.equal(joinPath("/home/a", "~/r"), null);
});

test("the repository is the nearest .git, a folder or a file", async () => {
  assert.equal(await repoOf("C:/work/repo/src", io), "C:/work/repo");
  assert.ok(samePath(await repoOf("c:/WORK/repo/src", io), "C:/work/repo"));
  assert.equal(samePath("/home/A", "/home/a"), false, "case counts outside Windows form");
  assert.equal(await repoOf("C:/work/repo/tests/tmp/t", io), "C:/work/repo/tests/tmp/t");
  assert.equal(await repoOf("C:/work/repo/wt", io), "C:/work/repo/wt");
  assert.equal(await repoOf("C:/elsewhere", io), null);
  assert.equal(await repoOf("/home/a/r/x", io), "/home/a/r");
});

test("adoption: the block, outside fenced code, with its end marker", async () => {
  assert.equal(await adoptionOf("C:/work/repo", io), "adopted");
  assert.equal(await adoptionOf("C:/work/repo/wt", io), "adopted");
  assert.equal(await adoptionOf("C:/work/plain", io), "not");
  assert.equal(await adoptionOf("C:/work/fenced", io), "not");
  assert.equal(await adoptionOf("C:/work/open", io), "not");
  assert.equal(await adoptionOf("C:/work/repo/tests/tmp/t", io), "not");
  assert.equal(await adoptionOf("C:/work/broken", io), "unknown");
  assert.equal(await adoptionOf(null, io), "not");
});

test("AE26: from a folder that is not adopted into one that is", async () => {
  assert.deepEqual(await place("cd ../repo && git add -A", "C:/work/plain"), [{ argv: "git add -A", places: ["C:/work/repo|C:/work/repo|adopted"] }]);
  assert.deepEqual(await place("git -C ../repo add -A", "C:/work/plain"), [{ argv: "git -C ../repo add -A", places: ["C:/work/repo|C:/work/repo|adopted"] }]);
  assert.deepEqual(await place("cd /c/work/repo/src; git -C .. add .", "C:/work/plain"), [{ argv: "git -C .. add .", places: ["C:/work/repo|C:/work/repo|adopted"] }]);
  assert.deepEqual(await place("git -C a -C b status", "C:/work"), [{ argv: "git -C a -C b status", places: ["C:/work/a/b|-|not"] }]);
});

test("AE27: from an adopted folder into a repository that is not", async () => {
  assert.deepEqual(await place("cd tests/tmp/t && git add -A", "C:/work/repo"), [{ argv: "git add -A", places: ["C:/work/repo/tests/tmp/t|C:/work/repo/tests/tmp/t|not"] }]);
  assert.deepEqual(await place("mkdir -p n && cd n && git init && git add -A", "C:/work/repo"), [
    { argv: "mkdir -p n", places: ["C:/work/repo|C:/work/repo|adopted"] },
    { argv: "git init", places: ["C:/work/repo/n|C:/work/repo|adopted"] },
    { argv: "git add -A", places: ["C:/work/repo/n|C:/work/repo/n|not"] },
  ]);
  assert.deepEqual((await place("git clone https://x/y/z.git && cd z && git add -A", "C:/work/repo")).at(-1), { argv: "git add -A", places: ["C:/work/repo/z|C:/work/repo/z|not"] });
});

test("a cd to a folder that does not exist judges both folders", async () => {
  assert.deepEqual(await place("cd nothere; git add -A", "C:/work/plain"), [{ argv: "git add -A", places: ["C:/work/plain/nothere|C:/work/plain|not", "C:/work/plain|C:/work/plain|not"] }]);
});

test("unknown folders, and the folders a shell restores", async () => {
  assert.deepEqual((await place("cd $X && git add -A", "C:/work/repo"))[0].places, ["?|-|unknown"]);
  assert.deepEqual((await place("cd ~ && git add -A", "C:/work/repo"))[0].places, ["?|-|unknown"]);
  assert.deepEqual((await place("popd; git add -A", "C:/work/repo"))[0].places, ["?|-|unknown"]);
  assert.deepEqual((await place("cd ../plain && cd - && git add -A", "C:/work/repo"))[0].places, ["C:/work/repo|C:/work/repo|adopted"]);
  assert.deepEqual((await place("pushd ../plain && popd && git add -A", "C:/work/repo"))[0].places, ["C:/work/repo|C:/work/repo|adopted"]);
  assert.deepEqual((await place('cd "$(git rev-parse --show-toplevel)" && git add -A', "C:/work/repo/src")).at(-1).places, ["C:/work/repo|C:/work/repo|adopted"]);
  assert.deepEqual((await place("(cd ../plain && git status) && git add -A", "C:/work/repo")).at(-1).places, ["C:/work/repo|C:/work/repo|adopted"]);
  assert.deepEqual((await place("cd ../plain | cat; git add -A", "C:/work/repo")).at(-1).places, ["C:/work/repo|C:/work/repo|adopted"]);
});

test("GIT_DIR or GIT_WORK_TREE in a command's environment is unknown", async () => {
  assert.deepEqual((await place("GIT_DIR=x git add .", "C:/work/repo"))[0].places, ["?|-|unknown"]);
});

test("PowerShell's folder changes", async () => {
  assert.deepEqual((await place("Set-Location ..\\repo; git add -A", "C:/work/plain", "powershell"))[0].places, ["C:/work/repo|C:/work/repo|adopted"]);
  assert.deepEqual((await place("Push-Location ..\\plain; Pop-Location; git add -A", "C:/work/repo", "powershell"))[0].places, ["C:/work/repo|C:/work/repo|adopted"]);
});

test("an unreadable AGENTS.md is unknown, not adopted", async () => {
  assert.deepEqual((await place("git add -A", "C:/work/broken"))[0].places, ["C:/work/broken|C:/work/broken|unknown"]);
});
