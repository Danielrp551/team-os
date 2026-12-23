// The guards of F1: staging everything, and commands that cannot be read, in process.
// Covers AE1 to AE4, AE21, AE22 in part, AE23 to AE25 of docs/initiatives/hooks/spec.md.

import { test } from "node:test";
import assert from "node:assert/strict";
import { judgeShell, concerns } from "../../plugins/team-os/lib/guards.mjs";
import { fakeIo, BLOCK } from "./helpers.mjs";

const io = fakeIo({
  "C:/work/repo/.git/": "",
  "C:/work/repo/AGENTS.md": `${BLOCK}\n`,
  "C:/work/repo/src/a.ts": "",
  "C:/work/plain/.git/": "",
  "C:/work/plain/AGENTS.md": "# Not adopted\n",
});
const REPO = "C:/work/repo";

const answer = async (text, { shell = "bash", start = REPO } = {}) => {
  const r = await judgeShell(text, shell, start, io);
  return r.answer === "pass" ? "pass" : `${r.answer} ${r.rule}`;
};
const each = async (texts, expected, opts) => {
  for (const t of texts) assert.equal(await answer(t, opts), expected, t);
};

test("AE1, AE2: staging everything is refused, with or without a path", async () => {
  await each(
    [
      "git add -A", "git add --all", "git add --al", "git add -fA", "git add -A src/", "git add --no-ignore-removal",
      "git add .", "git add ./", "git add :/", "git add ':(top)'", "git add ..", "git add C:/work/repo", "git add '*'",
      'git add "."', "git add -N .", "git add -u", "git add --update", "cd src && git add ..",
    ],
    "refuse TO-GIT-2",
  );
});

test("AE3: git commit -a is refused in every spelling", async () => {
  await each(["git commit -a", "git commit --all -m x", "git commit -am x", "git commit -qa", "git commit -a -m x", "git commit -m x -a"], "refuse TO-GIT-2");
});

test("AE4: staging by path, and the look-alikes, pass", async () => {
  await each(
    [
      "git add src/a.ts", "git add -u src/", "git add src/*.ts", "git add -p", "git add -p .", "git add -i", "git add -- -A",
      "git add -n -A", "git add -An", "git add -n .", "git add --dry-run .", "git commit -m x", "git commit -m x src/a.ts", "git status",
    ],
    "pass",
  );
});

test("AE21: a guarded spelling as data passes", async () => {
  await each(
    [
      'echo "git add -A"', 'grep -- "git add -A" notes.md', "git status # git add -A", 'git log --grep "add -A"',
      'git commit -m "-a"', 'git commit -m "never use git add -A"', "cat <<'EOF' > notes.md\ngit add -A\nEOF",
      "git commit -m \"$(cat <<'EOF'\nStop using git add -A and commit -a\n\nCo-Authored-By: x\nEOF\n)\"",
    ],
    "pass",
  );
});

test("AE22 in part: what a substitution or an unquoted heredoc runs is judged", async () => {
  await each(['git commit -m "$(git add -A)"', "echo `git add .`", "cat <<EOF\n$(git add .)\nEOF"], "refuse TO-GIT-2");
});

test("AE23: PowerShell gives the same answers", async () => {
  const ps = { shell: "powershell" };
  await each(["git add -A", "git add .", "& git add -A", "git.exe add -A", "Get-ChildItem | ForEach-Object { git add -A }", "(git add .)", "git commit --% -a -m x", "git commit -am x"], "refuse TO-GIT-2", ps);
  await each(["git add src/a.ts", "git commit -m 'git add -A'", "echo 'git add -A'", "git status # git add -A", "git add `-u src/"], "pass", ps);
});

test("AE24: a command that cannot be read asks, naming why", async () => {
  for (const t of ['git commit -m "unclosed', "git add $FILES", "$GIT add -A", 'bash -c "git add $F"', "git --exotic add .", "GIT_DIR=x git add ."]) {
    const r = await judgeShell(t, "bash", REPO, io);
    assert.equal(r.answer, "ask", t);
    assert.match(r.reason, /could not be read/, t);
  }
  const big = await judgeShell("git status " + "x".repeat(128 * 1024), "bash", REPO, io);
  assert.equal(big.answer, "ask");
  const exact = "echo " + "x".repeat(128 * 1024 - 5);
  assert.equal((await judgeShell(exact, "bash", REPO, io)).answer, "pass");
  assert.equal((await judgeShell(exact + "y", "bash", REPO, io)).answer, "pass", "over the limit but no guarded word");
});

test("AE24: look-alikes of git in text that cannot be read do not ask", async () => {
  await each(['echo "unclosed github', 'cat .gitignore "unclosed', 'gitleaks detect "unclosed', 'echo "digit'], "pass");
});

test("AE25: nothing acts outside an adopted repository", async () => {
  await each(["git add -A", "git commit -a", 'bash -c "git add -A"'], "pass", { start: "C:/work/plain" });
  await each(["git add -A"], "pass", { start: "C:/elsewhere" });
});

test("an unknown folder asks only when the session's repository is adopted", async () => {
  assert.equal(await answer("cd $X && git add -A"), "ask TO-GIT-2");
  assert.equal(await answer("cd $X && git add -A", { start: "C:/work/plain" }), "pass");
});

test("the answer says what to do instead, and whether the start is adopted", async () => {
  const r = await judgeShell("git add -A", "bash", REPO, io);
  assert.match(r.reason, /^TO-GIT-2: /);
  assert.match(r.reason, /git add <path>/);
  assert.equal(r.startAdopted, true);
  assert.equal((await judgeShell("git status", "bash", "C:/work/plain", io)).startAdopted, false);
});

test("the most restrictive answer wins across a command", async () => {
  assert.equal(await answer("git add $X; git add -A"), "refuse TO-GIT-2");
  assert.equal(await answer("git add src/a.ts && git add $X"), "ask TO-GIT-2");
});

test("an invented corpus of everyday safe commands passes, quickly", async () => {
  const safe = [
    "git status", "git status --short", "git diff", "git diff --cached", "git log --oneline -5", "git show HEAD --stat",
    "git add src/a.ts", "git add src/a.ts src/b.ts", "git add -- 'src/my file.ts'", "git commit -m 'Fix the parser'",
    "git commit -F msg.txt", "git push", "git push -u origin feature/x", "git pull --ff-only", "git fetch origin",
    "git switch -c feature/y", "git checkout main", "git branch -d old", "git rebase origin/main", "git stash", "git stash pop",
    "git rev-parse HEAD", "git rev-parse --show-toplevel", "git ls-files", "git blame src/a.ts", "git tag v1.0.0",
    "npm test", "npm run build", "node --test 'tests/*.test.mjs'", "npx tsc --noEmit", "ls -la", "cat package.json",
    "grep -rn 'TODO' src", "rg -n 'add -A' docs", "find . -name '*.md' | head", "wc -l src/*.ts", "mkdir -p build",
    "rm -rf build", "cp a b", "mv a b", "echo done", "pwd", "cd src && ls", "sed -n '1,20p' README.md",
    "head -50 CHANGELOG.md", "tail -f log.txt", "python -m pytest -q", "pip install -r requirements.txt",
    "curl -s https://example.com", "jq '.version' package.json", "gh pr view", "gh run list --limit 3", "date",
    "export X=1", "set -o pipefail && npm test | tail -3", "git log --format='%h %s' -3", "git diff --stat main...HEAD",
    "git commit -m \"$(cat <<'EOF'\nAdd the reader\n\nCo-Authored-By: x\nEOF\n)\"", "git -C ../other status", "git worktree list",
  ];
  assert.equal(safe.length, 60);
  const t0 = performance.now();
  for (const c of safe) assert.equal(await answer(c), "pass", c);
  const mean = (performance.now() - t0) / safe.length;
  console.log(`invented corpus: ${safe.length} commands, mean ${mean.toFixed(2)} ms`);
  assert.ok(mean < 50, `mean ${mean} ms`);
});

test("a folder or path from a variable set earlier in the command is judged; one from outside is unreadable", async () => {
  assert.equal(await answer('S=../repo; cd "$S" && git add -A', { start: "C:/work/plain" }), "refuse TO-GIT-2");
  assert.equal(await answer('F=src/a.ts && git add "$F"'), "pass");
  assert.equal(await answer('git -C "$X" add -A'), "ask TO-GIT-2");
});

test("an unknown folder or a dynamic -C asks only for a subcommand a guard reads", async () => {
  for (const t of ["cd $X && git status", 'for r in a b; do git -C "$r" rev-parse HEAD; done', 'git -C "$r" log --oneline -1']) {
    assert.equal(await answer(t), "pass", t);
  }
  assert.equal(await answer('for r in a b; do git -C "$r" add -A; done'), "ask TO-GIT-2");
});

test("one call reads each file at most once", async () => {
  const counting = fakeIo({ "C:/work/repo/.git/": "", "C:/work/repo/AGENTS.md": `${BLOCK}\n` });
  await judgeShell("git status && git add src/a.ts && git diff; git log", "bash", REPO, counting);
  const seen = counting.reads.filter((k) => k.endsWith("agents.md"));
  assert.equal(seen.length, 1, `AGENTS.md read ${seen.length} times`);
});

test("a command with no guarded word is decided without reading a file", async () => {
  const counting = fakeIo({ "C:/work/repo/.git/": "", "C:/work/repo/AGENTS.md": `${BLOCK}\n` });
  const r = await judgeShell("ls -la && npm test | tail -3", "bash", REPO, counting);
  assert.equal(r.answer, "pass");
  assert.equal(counting.reads.length, 0);
  assert.equal(concerns("ls -la"), false);
  assert.equal(concerns("cd x && git add -A"), true);
  assert.equal(concerns("echo github"), false);
});

test("review of F1: Bash forms that are not commands pass", async () => {
  await each(
    [
      "files=(a b); git add a", "declare -a x=(1 2); git status", "for ((i=0;i<3;i++)); do git log -1; done",
      "if (( x > 1 )); then git status; fi", "[[ $a =~ ^(a|b)$ ]] && git status", "[[ -n $x && ( $y = 1 ) ]] && git status",
      "find /home/u/git -name x", "find . -path '*/git/*'", "xargs grep -n git", "sh script.sh", "git commit -a --dry-run",
    ],
    "pass",
  );
});

test("review of F1: other spellings of staging everything are refused", async () => {
  await each(["git stage -A", "git stage .", "git add *", "cd src && git add ./.", "time git add -A"], "refuse TO-GIT-2");
});

test("review of F1: commands F1 could not follow are read in F2", async () => {
  await each(["env git add -A", "command git add -A", "sudo git add -A", "nice git add -A", "timeout 5 git add -A"], "refuse TO-GIT-2");
});

test("review of F1: commands that still cannot be followed ask", async () => {
  await each(
    [
      "export GIT_DIR=x && git add -A", "echo 'git add -A' | sh", "find . -name '*.ts' -exec git add {} +", "ls | xargs git add",
      "git status " + "$(".repeat(5000),
    ],
    "ask TO-GIT-2",
  );
});
