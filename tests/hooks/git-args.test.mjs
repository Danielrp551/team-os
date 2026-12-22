// git's arguments: global options, combined flags, prefixes, values and "--", in process.
// Supports AE1 to AE4 of docs/initiatives/hooks/spec.md.

import { test } from "node:test";
import assert from "node:assert/strict";
import { parseGit } from "../../plugins/team-os/lib/git-args.mjs";

const g = (...argv) => parseGit(["git", ...argv]);

test("the subcommand comes after the global options of F1", () => {
  assert.equal(g("add", "-A").sub, "add");
  assert.equal(g("--no-pager", "-P", "-p", "--bare", "--no-optional-locks", "log").sub, "log");
  const r = g("-C", "a", "-C", "b", "-c", "x.y=1", "-cfoo.bar=2", "--git-dir=g", "--work-tree", "w", "add", ".");
  assert.equal(r.sub, "add");
  assert.deepEqual(r.cd, ["a", "b"]);
  assert.equal(r.gitDir, "g");
  assert.equal(r.workTree, "w");
  assert.deepEqual(r.config, ["x.y=1", "foo.bar=2"]);
});

test("another global option is unreadable in F1", () => {
  assert.ok(g("--exec-path=/x", "add", ".").unreadable);
  assert.ok(g("--namespace", "n", "add", ".").unreadable);
  assert.equal(g("add", "--exotic").unreadable, undefined);
});

test("add: combined short flags, prefixes, and paths", () => {
  assert.ok(g("add", "-fA").opts.has("all"));
  assert.ok(g("add", "-fA").opts.has("force"));
  assert.ok(g("add", "--al").opts.has("all"));
  assert.ok(g("add", "--a").opts.has("all"));
  assert.ok(g("add", "--no-ignore-removal").opts.has("all"));
  assert.ok(g("add", "-An").opts.has("dry-run"));
  assert.ok(g("add", "-u").opts.has("update"));
  assert.deepEqual(g("add", "-v", "src/a.ts", "b").paths, ["src/a.ts", "b"]);
  assert.deepEqual(g("add", "--", "-A", "--all").paths, ["-A", "--all"]);
  assert.equal(g("add", "--", "-A").opts.has("all"), false);
  assert.deepEqual(g("add", "--chmod=+x", "run.sh").paths, ["run.sh"]);
  assert.deepEqual(g("add", "--pathspec-from-file", "list.txt").paths, []);
});

test("commit: values are never read as flags", () => {
  assert.ok(g("commit", "-a").opts.has("all"));
  assert.ok(g("commit", "-qa").opts.has("all"));
  assert.ok(g("commit", "-am", "msg").opts.has("all"));
  assert.ok(g("commit", "--all").opts.has("all"));
  assert.equal(g("commit", "-m", "-a").opts.has("all"), false);
  assert.equal(g("commit", "-m-a").opts.has("all"), false);
  assert.equal(g("commit", "--message=-a").opts.has("all"), false);
  assert.equal(g("commit", "--message", "-a").opts.has("all"), false);
  assert.equal(g("commit", "-F", "-a").opts.has("all"), false);
  assert.equal(g("commit", "--author", "-a <a@b.c>", "-m", "x").opts.has("all"), false);
  assert.equal(g("commit", "-uno", "-m", "x").opts.has("all"), false);
  assert.ok(g("commit", "-m", "x", "-a").opts.has("all"));
  assert.deepEqual(g("commit", "-m", "x", "src/a.ts").paths, ["src/a.ts"]);
});

test("a subcommand F1 does not read keeps its words", () => {
  const r = g("log", "--grep", "add -A");
  assert.equal(r.sub, "log");
  assert.deepEqual(r.words, ["--grep", "add -A"]);
});

test("git with no subcommand", () => {
  assert.equal(g().sub, null);
  assert.equal(g("--version").sub, null);
});
