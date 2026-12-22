// The reader of shell commands, for Bash and PowerShell, in process.
// Covers the reading part of AE21, AE23 and AE24 of docs/initiatives/hooks/spec.md.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readCommand, MAX_TEXT } from "../../plugins/team-os/lib/shell.mjs";

const runs = (r) => r.steps.flatMap(function flat(s) { return s.kind === "scope" ? s.steps.flatMap(flat) : [s]; }).filter((s) => s.kind === "run");
const argvs = (text, shell = "bash") => runs(readCommand(text, shell)).map((s) => s.argv);

test("bash: words, quotes and escapes", () => {
  assert.deepEqual(argvs(`git add "src/my file.ts" 'b c' d\\ e`), [["git", "add", "src/my file.ts", "b c", "d e"]]);
  assert.deepEqual(argvs(`git commit -m "say \\"hi\\" and \\$HOME"`), [["git", "commit", "-m", 'say "hi" and $HOME']]);
  assert.deepEqual(argvs(`git add "."`), [["git", "add", "."]]);
  assert.deepEqual(argvs(`g""it a'd'd -A`), [["git", "add", "-A"]]);
});

test("bash: separators split simple commands", () => {
  assert.deepEqual(argvs("a; b && c || d | e |& f & g\nh"), [["a"], ["b"], ["c"], ["d"], ["e"], ["f"], ["g"], ["h"]]);
  assert.deepEqual(argvs("echo 'a; b && c'"), [["echo", "a; b && c"]]);
});

test("bash: comments, line continuations and reserved words", () => {
  assert.deepEqual(argvs("git status # git add -A"), [["git", "status"]]);
  assert.deepEqual(argvs("echo a#b"), [["echo", "a#b"]]);
  assert.deepEqual(argvs("git add \\\n  src/a.ts"), [["git", "add", "src/a.ts"]]);
  assert.deepEqual(argvs("if true; then git add .; fi"), [["true"], ["git", "add", "."]]);
  assert.deepEqual(argvs("for f in a b; do echo $f; done"), [["echo", "$f"]]);
});

test("bash: redirections take their target, not the command's arguments", () => {
  assert.deepEqual(argvs("git diff > out.txt 2>&1"), [["git", "diff"]]);
  assert.deepEqual(argvs("cat < in.txt >> out.txt"), [["cat"]]);
});

test("bash: a heredoc body is the command's input, never words", () => {
  const r = readCommand("cat <<'EOF' > notes.md\ngit add -A\nEOF\ngit status", "bash");
  assert.deepEqual(runs(r).map((s) => s.argv), [["cat"], ["git", "status"]]);
  assert.equal(runs(r)[0].input, "git add -A\n");
  const dashed = readCommand("cat <<-EOF\n\tgit add .\n\tEOF\necho done", "bash");
  assert.deepEqual(runs(dashed).map((s) => s.argv), [["cat"], ["echo", "done"]]);
  assert.deepEqual(argvs("cat <<< 'git add -A'"), [["cat"]]);
});

test("bash: assignments before a program are its environment", () => {
  const [s] = runs(readCommand("HUSKY=0 FOO='a b' git commit -m x", "bash"));
  assert.deepEqual(s.argv, ["git", "commit", "-m", "x"]);
  assert.deepEqual(s.env, { HUSKY: "0", FOO: "a b" });
});

test("bash: expansions make a word dynamic", () => {
  const [s] = runs(readCommand('git add $FILES "${X}" plain', "bash"));
  assert.deepEqual(s.dynamic, [false, false, true, true, false]);
  const [c] = runs(readCommand("$GIT add -A", "bash"));
  assert.equal(c.dynamic[0], true);
});

test("bash: an unquoted glob is the shell's, a quoted one is the program's", () => {
  const [s] = runs(readCommand("git add src/*.ts '*' \"*\"", "bash"));
  assert.deepEqual(s.globbed, [false, false, true, false, false]);
});

test("bash: a substitution is read as commands that run first, and its word is dynamic", () => {
  const r = readCommand('git commit -m "$(git add -A)" && echo `git add .`', "bash");
  assert.deepEqual(runs(r).map((s) => s.argv), [["git", "add", "-A"], ["git", "commit", "-m", ""], ["git", "add", "."], ["echo", ""]]);
  assert.equal(runs(r)[1].dynamic[3], true);
  assert.deepEqual(argvs("echo $(echo $(git status))"), [["git", "status"], ["echo", ""], ["echo", ""]]);
});

test("bash: Claude Code's usual commit is a heredoc to cat inside a substitution", () => {
  const text = "git commit -m \"$(cat <<'EOF'\nFix the thing: git add -A was wrong\n\nCo-Authored-By: x\nEOF\n)\"";
  const r = readCommand(text, "bash");
  assert.deepEqual(r.errors, []);
  assert.deepEqual(runs(r).map((s) => s.argv), [["cat"], ["git", "commit", "-m", ""]]);
  assert.match(runs(r)[0].input, /git add -A was wrong/);
});

test("bash: an unquoted heredoc runs its substitutions, a quoted one does not", () => {
  assert.deepEqual(argvs("cat <<EOF\nnow $(git add .)\nEOF"), [["cat"], ["git", "add", "."]]);
  assert.deepEqual(argvs("cat <<'EOF'\nnow $(git add .)\nEOF"), [["cat"]]);
  assert.deepEqual(argvs("cat <<A && cat <<B\none\nA\ntwo\nB\necho end"), [["cat"], ["cat"], ["echo", "end"]]);
});

test("bash: ANSI-C quotes", () => {
  assert.deepEqual(argvs("echo $'a\\\\nb'"), [["echo", "a\\nb"]]);
});

test("bash: a cd inside a pipeline or in the background moves nothing after it", () => {
  const r = readCommand("cd a | cat; cd b & git status", "bash");
  assert.deepEqual(r.steps.map((s) => s.kind), ["scope", "scope", "scope", "run"]);
});

test("bash: folder changes, and a subshell is a scope", () => {
  const r = readCommand("cd sub && (cd inner && git status) && pushd ../x && popd && cd - && cd", "bash");
  const kinds = r.steps.map((s) => (s.kind === "cd" ? `cd:${s.to ?? (s.pop ? "pop" : s.back ? "back" : "home")}` : s.kind));
  assert.deepEqual(kinds, ["cd:sub", "scope", "cd:../x", "cd:pop", "cd:back", "cd:home"]);
  assert.equal(r.steps[2].push, true);
  const scope = r.steps[1];
  assert.deepEqual(scope.steps.map((s) => s.kind), ["cd", "run"]);
});

test("bash: a folder built at run time is unknown", () => {
  const [s] = readCommand("cd $DIR && git add -A", "bash").steps;
  assert.equal(s.kind, "cd");
  assert.equal(s.to, null);
  assert.equal(s.dynamic, true);
});

test("bash: what cannot be read is reported, with the steps read so far", () => {
  for (const [text, why] of [
    ['git commit -m "unclosed', /quote/],
    ["cat <<EOF\nno end", /heredoc/],
    ["(git add -A", /parenthes/],
  ]) {
    const r = readCommand(text, "bash");
    assert.ok(r.errors.some((e) => why.test(e)), `${text}: ${r.errors}`);
  }
  const long = readCommand("echo " + "x".repeat(MAX_TEXT), "bash");
  assert.ok(long.errors.some((e) => /128 KiB/.test(e)));
  assert.deepEqual(long.steps, []);
});

test("bash: the program's name loses its folder, its extension and its case", () => {
  assert.deepEqual(argvs("/usr/bin/git add -A; C:/Program\\ Files/Git/cmd/git.exe status; GIT.EXE log"), [["git", "add", "-A"], ["git", "status"], ["git", "log"]]);
});

test("powershell: quotes, the backtick, here-strings and comments", () => {
  const ps = (t) => argvs(t, "powershell");
  assert.deepEqual(ps(`git add 'it''s' "a\`"b" c\`-A`), [["git", "add", "it's", 'a"b', "c-A"]]);
  assert.deepEqual(ps("git status # git add -A"), [["git", "status"]]);
  assert.deepEqual(ps("<# git add -A #> git status"), [["git", "status"]]);
  assert.deepEqual(ps("git add `\n  src/a.ts"), [["git", "add", "src/a.ts"]]);
  const r = readCommand("$m = @'\ngit add -A\n'@\ngit commit -m $m", "powershell");
  assert.deepEqual(runs(r).map((s) => s.argv), [["git", "commit", "-m", "$m"]]);
});

test("powershell: separators, the call operator and stop-parsing", () => {
  const ps = (t) => argvs(t, "powershell");
  assert.deepEqual(ps("git add . ; git status && git log || echo x | Out-Null"), [["git", "add", "."], ["git", "status"], ["git", "log"], ["echo", "x"], ["out-null"]]);
  assert.deepEqual(ps("& git add -A"), [["git", "add", "-A"]]);
  assert.deepEqual(ps("& 'C:\\Program Files\\Git\\cmd\\git.exe' add -A"), [["git", "add", "-A"]]);
  assert.deepEqual(ps('git commit --% -a -m "x y"'), [["git", "commit", "-a", "-m", '"x', 'y"']]);
});

test("powershell: $env assignments reach the commands after them", () => {
  const r = readCommand("$env:HUSKY = '0'; git commit -m x", "powershell");
  const [s] = runs(r);
  assert.deepEqual(s.env, { HUSKY: "0" });
});

test("powershell: variables and subexpressions make a word dynamic, single quotes do not", () => {
  const s = runs(readCommand(`git add $files "$($x)" '$literal'`, "powershell")).find((x) => x.argv[0] === "git");
  assert.deepEqual(s.dynamic, [false, false, true, true, false]);
});

test("powershell: blocks and parentheses hold commands", () => {
  const ps = (t) => argvs(t, "powershell");
  assert.deepEqual(ps("Get-ChildItem | ForEach-Object { git add -A }"), [["get-childitem"], ["foreach-object"], ["git", "add", "-A"]]);
  assert.deepEqual(ps("if ($x) { git add . } else { git status }"), [["$x"], ["git", "add", "."], ["git", "status"]]);
  assert.deepEqual(ps("try { git add -A } catch { echo no }"), [["git", "add", "-A"], ["echo", "no"]]);
  assert.deepEqual(ps("(git add .)"), [["git", "add", "."]]);
  assert.deepEqual(ps("echo $(git add -A)"), [["git", "add", "-A"], ["echo", ""]]);
});

test("powershell: stop-parsing ends at a newline or a pipe", () => {
  assert.deepEqual(argvs("git commit --% -a | Out-Null\ngit status", "powershell"), [["git", "commit", "-a"], ["out-null"], ["git", "status"]]);
});

test("powershell: folder changes", () => {
  const r = readCommand("Set-Location sub; Push-Location ..\\x; Pop-Location; sl y; cd z", "powershell");
  assert.deepEqual(r.steps.map((s) => s.to ?? (s.pop ? "pop" : "?")), ["sub", "..\\x", "pop", "y", "z"]);
});

test("powershell: what cannot be read is reported", () => {
  assert.ok(readCommand("git commit -m 'unclosed", "powershell").errors.some((e) => /quote/.test(e)));
  assert.ok(readCommand("$m = @'\nno end", "powershell").errors.some((e) => /here-string/.test(e)));
});

test("bash: a function definition is read as its body", () => {
  assert.deepEqual(argvs("f(){ git status; }; f; g() { echo x; }"), [["git", "status"], ["f"], ["echo", "x"]]);
});

test("bash: a subshell may be followed by redirections", () => {
  const r = readCommand("(time pre-commit run) 2>&1 | tail -5", "bash");
  assert.deepEqual(r.errors, []);
  assert.deepEqual(runs(r).map((s) => s.argv), [["pre-commit", "run"], ["tail", "-5"]]);
});

test("bash: a variable assigned earlier in the same command is known", () => {
  const r = readCommand('S=/a/b; cd "$S/c" && export D=x; cd ${D}; T=$(pwd); cd $T; S2=1 git status; cd "$S2"', "bash");
  const cds = r.steps.filter((s) => s.kind === "cd");
  assert.deepEqual(cds.map((s) => s.to), ["/a/b/c", "x", null, null]);
  assert.deepEqual(cds.map((s) => Boolean(s.dynamic)), [false, false, true, true]);
});

test("bash: a process substitution is read as the commands it runs", () => {
  const r = readCommand("diff <(git show a:x) <(sed -n 1p y) | head", "bash");
  assert.deepEqual(r.errors, []);
  assert.deepEqual(runs(r).map((s) => s.argv), [["git", "show", "a:x"], ["sed", "-n", "1p", "y"], ["diff", "", ""], ["head"]]);
});
