// The guards of F2: commands carried by other commands, skipped hooks and rewritten branches, in process.
// Covers AE5 to AE13, AE22 and AE23 of docs/initiatives/hooks/spec.md, and the review of F2's plan.

import { test } from "node:test";
import assert from "node:assert/strict";
import { judgeShell, concerns } from "../../plugins/team-os/lib/guards.mjs";
import { createOnce, callKey } from "../../plugins/team-os/lib/once.mjs";
import { fakeIo, BLOCK } from "./helpers.mjs";

const ADOPTION = JSON.stringify({ company: { prefix: "ACME", deny: ["Read(./.env)"], sharedBranches: ["main", "release/*"] } });
const io = fakeIo({
  "C:/work/repo/.git/HEAD": "ref: refs/heads/feature\n",
  "C:/work/repo/AGENTS.md": `${BLOCK}\n`,
  "C:/work/repo/.team-os/adoption.json": ADOPTION,
  "C:/work/repo/src/a.ts": "",
  "C:/work/repo/sub/x.ts": "",
  "C:/work/onmain/.git/HEAD": "ref: refs/heads/main\n",
  "C:/work/onmain/AGENTS.md": `${BLOCK}\n`,
  "C:/work/onmain/.team-os/adoption.json": ADOPTION,
  "C:/work/detached/.git/HEAD": "3f1c2a9d0b6e4f8a7c5d2e1b0a9f8e7d6c5b4a3f\n",
  "C:/work/detached/AGENTS.md": `${BLOCK}\n`,
  "C:/work/detached/.team-os/adoption.json": ADOPTION,
  "C:/work/tree/.git": "gitdir: ../repo/.git/worktrees/tree\n",
  "C:/work/repo/.git/worktrees/tree/HEAD": "ref: refs/heads/release/2.0\n",
  "C:/work/tree/AGENTS.md": `${BLOCK}\n`,
  "C:/work/tree/.team-os/adoption.json": ADOPTION,
  "C:/work/old/.git/HEAD": "ref: refs/heads/main\n",
  "C:/work/old/AGENTS.md": `${BLOCK}\n`,
  "C:/work/old/.team-os/adoption.json": JSON.stringify({ company: { prefix: "ACME", deny: [] } }),
  "C:/work/plain/.git/HEAD": "ref: refs/heads/main\n",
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
const ps = { shell: "powershell" };
const enc = (s) => Buffer.from(s, "utf16le").toString("base64");

// ---------------------------------------------------------------------------------------------
// Refuse once, then ask (D-7, D-8)

test("D-7, D-8: a call is new the first time, seen when repeated, new again when a letter changes", () => {
  const seen = createOnce(3);
  const k = callKey("Bash", "C:/r", "git commit --no-verify -m x");
  assert.equal(seen(k), false);
  assert.equal(seen(k), true);
  assert.equal(seen(callKey("Bash", "C:/r", "git commit --no-verify -m y")), false);
  assert.equal(seen(callKey("Bash", "C:/other", "git commit --no-verify -m x")), false);
  assert.equal(seen(callKey("PowerShell", "C:/r", "git commit --no-verify -m x")), false);
});

test("D-7, D-8: the memory keeps the last keys only", () => {
  const seen = createOnce(2);
  seen("a"); seen("b"); seen("c");
  assert.equal(seen("a"), false, "the oldest was dropped");
  assert.equal(seen("c"), true);
});

// ---------------------------------------------------------------------------------------------
// Carried commands (AE22, AE23)

test("AE22: a command carried by a shell, PowerShell, cmd or an evaluator is judged as if it ran directly", async () => {
  await each(
    [
      'bash -c "git add -A"', "sh -c 'git add .'", "bash -lc 'git add -A'", "bash -Eeuc 'git add -A'", "bash -c -- 'git add -A'",
      "bash -c 'git add -A' x y", "zsh -c 'cd sub && git add ..'", 'eval "git add -A"', "bash <<'EOF'\ngit add -A\nEOF",
      'bash <<< "git add -A"', 'powershell -Command "git add -A"', 'pwsh -NoProfile -c "git add ."', 'powershell "git add -A"',
      `powershell -EncodedCommand ${enc("git add -A")}`, `pwsh -enc ${enc("git add .")}`, 'cmd /c "git add -A"', 'cmd //c "git add -A"',
      'cmd /c "cd sub && git add .."', `bash -c "bash -c 'git add -A'"`,
    ],
    "refuse TO-GIT-2",
  );
  await each(['bash -c "git add src/a.ts"', 'powershell -Command "git status"', 'cmd /c "git add src/a.ts"', "eval 'git log -1'"], "pass");
});

test("AE22: the quick reject lets an encoded PowerShell command through to be read", () => {
  assert.equal(concerns(`powershell -enc ${enc("git add -A")}`), true);
  assert.equal(concerns("powershell -ExecutionPolicy Bypass -File build.ps1"), false);
});

test("AE22: wrappers run the command after their own options, with their environment and folder", async () => {
  await each(
    [
      "env git add -A", "env -i PATH=/bin git add -A", "env -u X git add -A", "sudo -u ana git add -A", "sudo -E git add .",
      "timeout 10 git add -A", "timeout -s KILL 5 git add -A", "nice -n 5 git add -A", "nice -10 git add -A", "nohup git add -A",
      "time -p git add -A", "command git add -A", "exec git add -A", "stdbuf -oL git add -A", "env -C sub git add ..",
      "env -S 'git add -A'", "/usr/bin/env git add -A", "doas git add -A", "ionice -c 3 git add -A", "taskset 0x1 git add -A",
    ],
    "refuse TO-GIT-2",
  );
  await each(["timeout 10 git status", "env -C sub git add x.ts", "command -v git", "sudo -l git", "nice git log", "sudo git commit -m \"don't\""], "pass");
});

test("review of F2's plan: a wrapper keeps its words as they are, so a message is never read as commands", async () => {
  await each(['timeout 10 git commit -m "fix; git add -A later"', 'sudo git commit -m "a && git add ."'], "pass");
});

test("AE22: what a command evaluates in place moves the folder for the commands after it", async () => {
  assert.equal(await answer('eval "cd C:/work/plain"; git add -A'), "pass", "eval moved the folder out of the adopted repository");
  assert.equal(await answer("bash -c 'cd sub'; git add src/a.ts"), "pass");
  assert.equal(await answer("bash -c 'cd C:/work/plain'; git add -A"), "refuse TO-GIT-2");
});

test("AE24: carried text that cannot be read asks", async () => {
  await each(
    [
      'bash -c "git add $F"', 'eval "$CMD git add"', "echo 'git add -A' | sh", "ls | xargs git add", "find . -name '*.ts' -exec git add {} +",
      "powershell -EncodedCommand not*base64", "env --frobnicate git add -A", 'cmd /c "git add %FILES%"',
      `bash -c "bash -c \\"bash -c 'bash -c \\\\\\"bash -c git\\\\\\"'\\""`,
    ],
    "ask TO-GIT-2",
  );
});

test("review of F2's plan: xargs and find with a git command no guard reads pass", async () => {
  await each(["ls | xargs git log", "find . -name x -exec git status {} \\;", "xargs -n 1 git rev-parse"], "pass");
});

test("AE23: PowerShell's own spellings of carried commands", async () => {
  await each(["iex 'git add -A'", "Invoke-Expression -Command 'git add .'", "& git add -A", "cmd /c 'git add -A'"], "refuse TO-GIT-2", ps);
});

// ---------------------------------------------------------------------------------------------
// Skipping hooks (TO-GIT-5; AE5, AE6)

test("AE5: skipping hooks asks, naming TO-GIT-5", async () => {
  await each(
    [
      "git commit --no-verify -m x", "git commit -n -m x", "git commit -nm x", "git commit --no-verif -m x", "git push --no-verify",
      "git merge --no-verify topic", "git pull --no-verify", "git rebase --no-verify main", "git am --no-verify x.patch", "git am -n x.patch",
      "git -c core.hooksPath=/dev/null commit -m x", "git -c CORE.HOOKSPATH=x push", "HUSKY=0 git commit -m x", "LEFTHOOK=0 git commit -m x",
      "LEFTHOOK=false git push", "SKIP=gitleaks git commit -m x", "export SKIP=gitleaks; git commit -m x",
      "GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.hooksPath GIT_CONFIG_VALUE_0=/dev/null git commit -m x",
      "env HUSKY=0 git commit -m x", "sudo HUSKY=0 git commit -m x", "bash -c 'git commit --no-verify -m x'",
    ],
    "ask TO-GIT-5",
  );
  await each(["$env:HUSKY='0'; git commit -m x", "$env:HUSKY = '0'; git commit -m x", "git commit --no-verify -m x"], "ask TO-GIT-5", ps);
  await each(["set HUSKY=0&& git commit -m x"].map((c) => `cmd /c "${c}"`), "ask TO-GIT-5");
});

test("AE6: the look-alikes of skipping hooks pass", async () => {
  await each(
    [
      "git push -n", "git merge -n topic", "git pull -n", "git rebase -n main", "git commit --no-post-rewrite -m x", "HUSKY=1 git commit -m x",
      "SKIP= git commit -m x", "git config core.hooksPath .githooks", 'git commit -m "--no-verify"', 'git merge -m "--no-verify" topic',
      "export HUSKY=0; git status", "(export HUSKY=0); git commit -m x", "export HUSKY=0; unset HUSKY; git commit -m x",
    ],
    "pass",
  );
  await each(["$env:HUSKY='0'; git status", "$env:SKIP=$null; git commit -m x", '$env:PATH="C:\\Program Files\\Git\\cmd;$env:PATH"; git status'], "pass", ps);
});

test("review of F2's plan: in an unknown folder, a subcommand passes unless it skips hooks or rewrites", async () => {
  await each(['for r in a b; do git -C "$r" pull --ff-only; done', "cd $D && git push", "cd $D && git commit -m x"], "pass");
  assert.equal(await answer("cd $D && git commit --no-verify -m x"), "ask TO-GIT-5");
  assert.equal(await answer("cd $D && git push -f"), "ask TO-GIT-4");
});

// ---------------------------------------------------------------------------------------------
// Rewriting a branch (TO-GIT-4; AE7 to AE13)

test("AE7: forcing or deleting a shared branch is refused, a lease included", async () => {
  await each(
    [
      "git push -f origin main", "git push --force origin main", "git push origin +main", "git push --force-with-lease origin main",
      "git push --force-with-lease=main:abc123 origin main", "git push origin :main", "git push --delete origin main", "git push -d origin main",
      "git push -f origin feature:main", "git push -f origin HEAD:refs/heads/main", "git push -f origin HEAD:heads/main", "git push -f origin release/2.0",
      "git push -fu origin main", "git push origin main -f", "git push -f https://example.com/acme/app.git main",
    ],
    "refuse TO-GIT-4",
  );
  await each(["git push --force-with-lease", "git push -f origin @", "git push -f origin HEAD", "git push -f"], "refuse TO-GIT-4", { start: "C:/work/onmain" });
  assert.equal(await answer("git push -f", { start: "C:/work/tree" }), "refuse TO-GIT-4", "a worktree on release/2.0");
});

test("AE8: a force without a lease to a branch that is not shared is refused, naming --force-with-lease", async () => {
  for (const t of ["git push -f origin feature", "git push --force", "git push origin +feature", "git push --force-with-lease origin +feature", "git push --force --force-with-lease origin feature", "git push -f"]) {
    const r = await judgeShell(t, "bash", REPO, io);
    assert.equal(r.answer, "refuse", t);
    assert.match(r.reason, /--force-with-lease/, t);
  }
});

test("AE9: a lease to a branch that is not shared passes, and so does a plain push", async () => {
  await each(
    [
      "git push --force-with-lease", "git push --force-with-lease origin feature", "git push --force-with-lease=feature:abc origin feature",
      "git push --force-with-lease --force-if-includes origin feature", "git push origin main", "git push -u origin feature", "git push",
      "git push origin :old-topic", "git push --tags", "git push --all origin", "git push -f origin v1.0:refs/tags/v1.0",
      'git push --force-with-lease origin "$(git branch --show-current)"', "git push -n -f origin main", "git push --dry-run --mirror", "git push -h", "git push -f --help",
    ],
    "pass",
  );
});

test("AE10: a mirror, a prune, or a force with every branch, every tag or a wildcard is refused", async () => {
  await each(
    ["git push --mirror", "git push --mirror origin", "git push --prune origin 'refs/heads/*:refs/heads/*'", "git push -f --tags", "git push --force --all", "git push -f origin 'refs/heads/*:refs/heads/*'", "git push origin +:"],
    "refuse TO-GIT-4",
  );
  assert.equal(await answer("git push origin :"), "pass", "the matching refspec deletes nothing");
});

test("AE11: one refused refspec refuses the whole push", async () => {
  assert.equal(await answer("git push origin feature +main"), "refuse TO-GIT-4");
  assert.equal(await answer("git push origin feature other"), "pass");
});

test("AE12, AE13: the destination is the current branch, and a forcing push refuses when it cannot be known", async () => {
  await each(["git push -f", "git push --force-with-lease origin HEAD"], "refuse TO-GIT-4", { start: "C:/work/detached" });
  assert.equal(await answer("git push origin HEAD", { start: "C:/work/detached" }), "pass");
  await each(["git switch other && git push --force-with-lease", "git checkout -b x && git push --force-with-lease", "gh pr checkout 5 && git push --force-with-lease", "git rebase main other && git push --force-with-lease"], "refuse TO-GIT-4");
  assert.equal(await answer("git checkout -- src/a.ts && git push --force-with-lease"), "pass");
  assert.equal(await answer('git push -f origin "$BRANCH"'), "ask TO-GIT-4");
});

test("the shared branches come from adoption.json; without them nothing is shared, and the reason says so", async () => {
  assert.equal(await answer("git push --force-with-lease origin main", { start: "C:/work/old" }), "pass");
  const r = await judgeShell("git push -f origin main", "bash", "C:/work/old", io);
  assert.equal(r.answer, "refuse");
  assert.match(r.reason, /no company\.sharedBranches/);
});

test("AE23: PowerShell's spelling of pushes", async () => {
  await each(["git push -f origin main", "git push --force-with-lease origin main", "& git push origin +main"], "refuse TO-GIT-4", ps);
  await each(["git push --force-with-lease origin feature", "git push origin main"], "pass", ps);
});

test("nothing of F2 acts outside an adopted repository", async () => {
  await each(["git push -f origin main", "git commit --no-verify -m x", 'bash -c "git add -A"'], "pass", { start: "C:/work/plain" });
});
