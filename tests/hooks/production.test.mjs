// Production patterns (F3): parsing a runbook item, compiling Claude Code's Bash(…) shape, matching a
// command, and checking an item's examples. Written before lib/production.mjs.
// Covers AE14 and AE16 of docs/initiatives/hooks/spec.md.

import { test } from "node:test";
import assert from "node:assert/strict";
import { parseItem, compile, matchesRun, checkExamples, programsOf } from "../../plugins/team-os/lib/production.mjs";
import { readCommand } from "../../plugins/team-os/lib/shell.mjs";

const runOf = (text, shell = "bash") => readCommand(text, shell).steps.find((s) => s.kind === "run");
const match = (pattern, text, shell) => {
  const r = runOf(text, shell);
  return matchesRun(compile(pattern), r.argv, r.dynamic);
};

test("AE16: a runbook item parses into its pattern and its two examples", () => {
  assert.deepEqual(parseItem("- `Bash(acmectl deploy * --env prod*)` · matches `acmectl deploy api --env prod` · not `acmectl deploy api --env staging`"), {
    pattern: "Bash(acmectl deploy * --env prod*)",
    matches: "acmectl deploy api --env prod",
    notMatches: "acmectl deploy api --env staging",
  });
  assert.equal(parseItem("- `PowerShell(acmectl deploy *)` · matches `acmectl deploy api` · not `acmectl status`").pattern, "PowerShell(acmectl deploy *)");
});

test("AE16: an item without its shape or an example is an error that says what is missing", () => {
  for (const [line, why] of [
    ["- `acmectl deploy --env prod`", /Bash\(/],
    ["- `Bash(acmectl deploy *)` · matches `acmectl deploy api`", /not/],
    ["- `Bash(acmectl deploy *)` · not `acmectl status`", /matches/],
    ["- `Bash()` · matches `x` · not `y`", /empty/],
    ["- `Read(./.env)` · matches `x` · not `y`", /Bash\(/],
  ]) {
    const r = parseItem(line);
    assert.ok(r.error, line);
    assert.match(r.error, why, line);
  }
});

test("AE14: * matches any text, spaces included, and the rest matches itself", () => {
  assert.equal(match("Bash(acmectl deploy * --env prod*)", "acmectl deploy api --env prod"), "yes");
  assert.equal(match("Bash(acmectl deploy * --env prod*)", "acmectl deploy api web --env production"), "yes");
  assert.equal(match("Bash(acmectl deploy * --env prod*)", "acmectl deploy api --env staging"), "no");
  assert.equal(match("Bash(acmectl deploy * --env prod*)", "acmectl status"), "no");
  assert.equal(match("Bash(gcloud run services update-traffic *)", "gcloud run services update-traffic api --to-latest"), "yes");
  assert.equal(match("Bash(* --project acme-prod*)", "gcloud sql connect db --project acme-prod"), "yes");
});

test("AE14: quoting is removed before matching, as the shell does", () => {
  assert.equal(match("Bash(acmectl deploy * --env prod*)", 'acmectl deploy "api" --env \'prod\''), "yes");
});

test("AE14: the older :* suffix is a prefix that matches the command alone or with more", () => {
  assert.equal(match("Bash(acmectl release:*)", "acmectl release"), "yes");
  assert.equal(match("Bash(acmectl release:*)", "acmectl release v2 --now"), "yes");
  assert.equal(match("Bash(acmectl release:*)", "acmectl released"), "no");
});

test("AE14: the program is compared without its path, .exe, or case", () => {
  assert.equal(match("Bash(acmectl deploy *)", "/usr/local/bin/acmectl deploy api"), "yes");
  assert.equal(match("Bash(acmectl deploy *)", "ACMECTL.exe deploy api", "powershell"), "yes");
  assert.equal(match("PowerShell(acmectl deploy *)", "acmectl deploy api"), "yes", "a PowerShell pattern applies to Bash too");
});

test("AE24: a word built at run time that could make it match is maybe; one that cannot is no", () => {
  assert.equal(match("Bash(acmectl deploy * --env prod*)", "acmectl deploy api --env $ENV"), "maybe");
  assert.equal(match("Bash(acmectl deploy * --env prod*)", "acmectl deploy $SVC --env prod"), "yes");
  assert.equal(match("Bash(acmectl deploy * --env prod*)", "acmectl status $X"), "no");
});

test("AE16: an item's examples are checked against its own pattern", () => {
  assert.deepEqual(checkExamples(parseItem("- `Bash(acmectl deploy * --env prod*)` · matches `acmectl deploy api --env prod` · not `acmectl deploy api --env staging`")), []);
  const wide = checkExamples(parseItem("- `Bash(acmectl *)` · matches `acmectl deploy api --env prod` · not `acmectl status`"));
  assert.equal(wide.length, 1);
  assert.match(wide[0], /acmectl status/);
  const narrow = checkExamples(parseItem("- `Bash(acmectl deploy --env prod)` · matches `acmectl deploy api --env prod` · not `acmectl status`"));
  assert.match(narrow[0], /does not match/);
});

test("the program names of the patterns, for the quick reject; * when a program is a wildcard", () => {
  assert.deepEqual(programsOf(["Bash(acmectl deploy *)", "PowerShell(/opt/bin/Kubectl.exe apply *)"]), ["acmectl", "kubectl"]);
  assert.deepEqual(programsOf(["Bash(* --project acme-prod*)"]), ["*"]);
  assert.deepEqual(programsOf([]), []);
});

// ---------------------------------------------------------------------------------------------
// The review of F3's plan (2026-12-23)

test("review of F3: a trailing * also matches the command alone, as in Claude Code, and keeps a word boundary", () => {
  assert.equal(match("Bash(terraform apply *)", "terraform apply"), "yes");
  assert.equal(match("Bash(terraform apply *)", "terraform apply -auto-approve"), "yes");
  assert.equal(match("Bash(terraform apply *)", "terraform applyx"), "no");
  assert.equal(match("Bash(acmectl deploy:*)", "acmectl deploy-canary"), "no");
});

test("review of F3: assignments before the program match the command's environment", () => {
  const r = runOf("AWS_PROFILE=prod aws s3 rm s3://acme-data --recursive");
  assert.equal(matchesRun(compile("Bash(AWS_PROFILE=prod aws *)"), r.argv, r.dynamic, r.env), "yes");
  const s = runOf("AWS_PROFILE=dev aws s3 rm s3://acme-data --recursive");
  assert.equal(matchesRun(compile("Bash(AWS_PROFILE=prod aws *)"), s.argv, s.dynamic, s.env), "no");
  const t = runOf("aws s3 ls");
  assert.equal(matchesRun(compile("Bash(AWS_PROFILE=prod* aws *)"), t.argv, t.dynamic, t.env), "no");
});

test("review of F3: quotes in a pattern are removed, as the shell removes them from the command", () => {
  assert.equal(match('Bash(gh workflow run "Deploy prod" *)', 'gh workflow run "Deploy prod" --ref main'), "yes");
});

test("review of F3: a PowerShell example is read as PowerShell", () => {
  assert.deepEqual(checkExamples(parseItem("- `PowerShell(acmectl deploy * C:\\prod*)` · matches `acmectl deploy api C:\\prod\\api` · not `acmectl deploy api C:\\dev`")), []);
});

test("review of F3: what xargs adds is open, but the written words still rule a pattern out", async () => {
  const { matchesAppended } = await import("../../plugins/team-os/lib/production.mjs");
  const p = compile("Bash(acmectl deploy * --env prod*)");
  assert.equal(matchesAppended(p, ["acmectl", "deploy"], [false, false]), "maybe");
  assert.equal(matchesAppended(p, ["acmectl"], [false]), "maybe");
  assert.equal(matchesAppended(p, ["acmectl", "status"], [false, false]), "no");
  assert.equal(matchesAppended(p, ["terraform", "fmt"], [false, false]), "no");
});
