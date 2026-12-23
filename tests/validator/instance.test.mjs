// The INS checks (F4): a company instance's declarations, core.lock and runbook.
// Written before the checks. Seeded cases assert the exact set of findings with their severity,
// then disappear without their check (TO-TST-2).
// Covers AE4, AE6 and AE20 to AE22 of docs/initiatives/validator/spec.md.

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { makeTree, runCli, findingsOf, replace, edit, INSTANCE, REPO, TODAY } from "./helpers.mjs";
import { run, ALL_CHECKS } from "../../plugins/team-os/scripts/validate.mjs";

const D = "plugin/standard/declarations.md";
const L = "core.lock";
const M = ".claude-plugin/marketplace.json";
const R = "plugin/runbook/incident-runbook.md";
const BUNDLE = "bundles/all/.claude-plugin/plugin.json";
const SHA = "0123456789abcdef0123456789abcdef01234567";

const instance = (seed) => makeTree({ from: INSTANCE, seed, remote: "https://github.com/acme-org/acme-team-os.git" });
const lineIn = (dir, rel, needle, from = 0) => {
  const t = fs.readFileSync(path.join(dir, rel), "utf8").replace(/\r\n/g, "\n");
  const i = t.indexOf(needle, from);
  assert.ok(i >= 0, `${rel} holds ${needle}`);
  return t.slice(0, i).split("\n").length;
};
const section = (n) => new RegExp(`## TO-DCL-${n} ·[\\s\\S]*?(?=\\n## |$)`);

/** Exact findings [check, file, line, severity], the exit code, and each check seen to matter. */
function expect(dir, expected) {
  const r = runCli([dir, "--today", TODAY]);
  const got = findingsOf(r.stdout).map((f) => [f.check, f.file, f.line, f.severity]);
  assert.deepEqual(got, expected, r.stdout + r.stderr);
  assert.equal(r.code, expected.some((e) => e[3] === "error") ? 1 : 0, r.stdout + r.stderr);
  for (const check of new Set(expected.map((e) => e[0]))) {
    const without = run({ path: dir, format: "json", today: TODAY, writeIndex: false, base: null }, ALL_CHECKS.filter((k) => k.id !== check), {});
    assert.equal(without.findings.filter((f) => f.check === check).length, 0, `without ${check}, it is not reported`);
  }
  return r;
}

// ---- The clean instance, and the declarations file ----

test("the clean Acme instance passes, with its scope and summary", () => {
  const r = expect(instance(), []);
  assert.match(r.stdout.split("\n")[0], /instance \(\.\)/);
  assert.match(r.stdout, /^instance: 8 of 8 declarations, 0 errors, 0 warnings$/m);
});

test("a standard folder with only declarations is not empty, and declarations are not an area", () => {
  const dir = instance((d) => {
    fs.rmSync(path.join(d, "plugin", "standard", "backend.md"));
    fs.rmSync(path.join(d, "plugin", "standard", "index.json"), { force: true });
  });
  expect(dir, []);
});

test("the template copied as is gives one INS-02 per placeholder, and nothing else", () => {
  const template = fs.readFileSync(path.join(REPO, "plugins", "team-os", "templates", "instance", "declarations.md"), "utf8");
  const dir = instance((d) => fs.writeFileSync(path.join(d, D), template));
  const r = runCli([dir, "--today", TODAY]);
  const found = findingsOf(r.stdout);
  assert.ok(found.length > 10, r.stdout);
  assert.deepEqual([...new Set(found.map((f) => f.check))], ["INS-02"], r.stdout);
  assert.ok(found.every((f) => f.file === D && f.severity === "warning"), r.stdout);
});

// ---- INS-00 and INS-01 ----

test("INS-00: an instance without declarations; INS-01, INS-02 and INS-05 stay silent", () => {
  const dir = instance((d) => {
    fs.rmSync(path.join(d, D));
    replace(d, "README.md", "- [Declarations](plugin/standard/declarations.md)\n", "");
  });
  expect(dir, [["INS-00", L, 1, "error"]]);
});

test("INS-01: a missing required section is a warning that names its rule; TO-DCL-9 is optional", () => {
  const r = expect(instance((d) => edit(d, D, (t) => t.replace(section(3), "").replace(/\n{3,}/g, "\n\n"))), [["INS-01", D, 1, "warning"]]);
  assert.match(r.stdout, /TO-DCL-3/);
  expect(instance((d) => edit(d, D, (t) => t.replace(section(9), "").replace(/\n{3,}/g, "\n\n"))), []);
});

// ---- INS-02 ----

test("INS-02: placeholders, empty and deleted fields, repeated and unknown sections", () => {
  expect(instance((d) => replace(d, D, "- **Language people read:** Spanish", "- **Language people read:** {{language}}")), [["INS-02", D, 16, "warning"]]);
  expect(instance((d) => replace(d, D, "Prefix: ACME", "Prefix: {{PREFIX}}")), [["INS-02", D, 3, "warning"]]);
  expect(instance((d) => replace(d, D, "- **Shared branches:** main", "- **Shared branches:**")), [["INS-02", D, 22, "warning"]]);
  expect(instance((d) => replace(d, D, "- **Shared branches:** main\n", "")), [["INS-02", D, 19, "warning"]]);
  const repeated = instance((d) => edit(d, D, (t) => t + "\n## TO-DCL-2 · Languages\n\n- **Language people read:** English\n- **Claude Code `language` setting in our repositories:** \"english\"\n"));
  const rt = fs.readFileSync(path.join(repeated, D), "utf8");
  expect(repeated, [["INS-02", D, rt.slice(0, rt.lastIndexOf("## TO-DCL-2")).split("\n").length, "warning"]]);
  const unknown = instance((d) => edit(d, D, (t) => t + "\n## TO-DCL-99 · Extra\n\n- **Thing:** yes\n"));
  expect(unknown, [["INS-02", D, lineIn(unknown, D, "## TO-DCL-99"), "warning"]]);
});

test("INS-02: braces in inline code, a fence or a comment are not placeholders", () => {
  const dir = instance((d) => {
    replace(d, D, "- **Secret manager:** an invented vault", "- **Secret manager:** an invented vault, read with `vault read {{path}}`");
    replace(d, D, "## TO-DCL-8 · The toolbox", "<!-- {{a note}} -->\n\n```\n{{an example}}\n```\n\n## TO-DCL-8 · The toolbox");
  });
  expect(dir, []);
});

test("multi-line and nested values, and the paragraph after the runbook field, pass", () => {
  const dir = instance((d) => {
    replace(d, D, "- **Plugins by role:** everyone: acme-all", "- **Plugins by role:**\n  - backend: acme-backend\n  - everyone: acme-all");
    replace(d, D, "- **Incident runbook:** plugin/runbook/incident-runbook.md", "- **Incident runbook:** plugin/runbook/incident-runbook.md\n\nThe runbook holds the platforms, deploy and rollback, and the production command patterns that require authorization.");
  });
  expect(dir, []);
});

// ---- INS-03 ----

test("INS-03: core.lock and the pinned core must agree", () => {
  expect(instance((d) => fs.rmSync(path.join(d, L))), [["INS-03", M, 1, "error"]]);
  expect(instance((d) => replace(d, L, `sha: ${SHA}\n`, "")), [["INS-03", L, 1, "error"]]);
  expect(instance((d) => replace(d, L, `sha: ${SHA}`, "sha: 0123456")), [["INS-03", L, 3, "error"]]);
  expect(instance((d) => replace(d, L, `sha: ${SHA}`, `sha: ${"f".repeat(40)}`)), [["INS-03", L, 3, "error"]]);
  expect(instance((d) => replace(d, L, "repository: Danielrp551/team-os", "repository: someone/team-os")), [["INS-03", L, 1, "error"]]);
  const unpinned = instance((d) => replace(d, M, `,\n        "sha": "${SHA}"`, ""));
  expect(unpinned, [["INS-03", M, lineIn(unpinned, M, '"team-os"'), "error"]]);
});

test("INS-03: an upper-case sha, a full URL, CRLF and extra remote plugins pass", () => {
  const dir = instance((d) => {
    replace(d, L, `sha: ${SHA}`, `sha: ${SHA.toUpperCase()}`);
    edit(d, L, (t) => t.replace(/\r?\n/g, "\r\n"));
    replace(d, M, '"url": "Danielrp551/team-os"', '"url": "https://github.com/Danielrp551/team-os.git"');
    replace(d, M, '{ "name": "acme", "source": "./plugin" },', '{ "name": "a-tool", "source": { "source": "github", "repo": "someone/a-tool" } },\n    { "name": "acme", "source": "./plugin" },');
  });
  expect(dir, []);
});

// ---- INS-04 ----

test("INS-04: depending on the core with a version range", () => {
  const bundle = instance((d) => replace(d, BUNDLE, '"dependencies": ["acme"]', '"dependencies": ["acme", { "name": "team-os", "version": "^0.1" }]'));
  expect(bundle, [["INS-04", BUNDLE, lineIn(bundle, BUNDLE, '"team-os"'), "error"]]);
  const entry = instance((d) => replace(d, M, '{ "name": "acme", "source": "./plugin" },', '{ "name": "acme", "source": "./plugin", "dependencies": [{ "name": "team-os", "version": "0.0.24" }] },'));
  expect(entry, [["INS-04", M, lineIn(entry, M, '{ "name": "team-os", "version"'), "error"]]);
  const fine = instance((d) => replace(d, BUNDLE, '"dependencies": ["acme"]', '"dependencies": ["acme", "team-os", "team-os@acme-team-os", { "name": "team-os" }]'));
  expect(fine, []);
});

// ---- INS-05 ----

const RUNBOOK = "- **Incident runbook:** plugin/runbook/incident-runbook.md";
test("INS-05: a runbook that is missing, a placeholder, outside the root, or a folder", () => {
  expect(instance((d) => {
    fs.rmSync(path.join(d, R));
    replace(d, "README.md", "- [Incident runbook](plugin/runbook/incident-runbook.md)\n", "");
  }), [["INS-05", D, 36, "warning"]]);
  expect(instance((d) => replace(d, R, "an invented incident channel", "{{channel}}")), [["INS-05", R, 8, "warning"]]);
  expect(instance((d) => replace(d, D, RUNBOOK, "- **Incident runbook:** ../outside.md")), [["INS-05", D, 36, "warning"]]);
  expect(instance((d) => replace(d, D, RUNBOOK, "- **Incident runbook:** plugin/runbook")), [["INS-05", D, 36, "warning"]]);
});

test("INS-05: none in any spelling, a path in backticks, and a markdown link pass", () => {
  for (const value of ["none", "`None`", "none."]) expect(instance((d) => replace(d, D, RUNBOOK, `- **Incident runbook:** ${value}`)), []);
  expect(instance((d) => replace(d, D, RUNBOOK, "- **Incident runbook:** `plugin/runbook/incident-runbook.md`")), []);
  expect(instance((d) => replace(d, D, RUNBOOK, "- **Incident runbook:** [the runbook](../runbook/incident-runbook.md)")), []);
});

// ---- Severity per finding ----

test("each INS-01 finding takes the state of its own rule, and JSON carries the rule", () => {
  const core = fs.readFileSync(path.join(REPO, "plugins", "team-os", "standard", "declarations.md"), "utf8")
    .replace(/\r\n/g, "\n")
    .replace(/\[([^\]]*)\]\((?!https?:)[^)]*\)/g, "$1");
  const promoted = core.replace(/(### TO-DCL-2 ·[\s\S]*?\*\*State:\*\*) warn \(since [^)]*\)([\s\S]*?- \*\*Enforced by:\*\*)[^\n]*/, "$1 block (since 2026-12-21)$2 guard: the validator");
  assert.notEqual(promoted, core, "the copy promotes TO-DCL-2");
  const dir = instance((d) => {
    fs.mkdirSync(path.join(d, "plugins", "core-copy", "standard"), { recursive: true });
    fs.writeFileSync(path.join(d, "plugins", "core-copy", "standard", "declarations.md"), promoted);
    edit(d, D, (t) => t.replace(section(2), "").replace(section(3), "").replace(/\n{3,}/g, "\n\n"));
    replace(d, "plugin/standard/backend.md", "- **Varies:** TO-WRK-1, stricter: the worktree also carries the ticket.\n", "");
  });
  expect(dir, [["INS-01", D, 1, "error"], ["INS-01", D, 1, "warning"]]);
  const report = JSON.parse(runCli([dir, "--today", TODAY, "--format", "json"]).stdout);
  assert.deepEqual(report.findings.filter((f) => f.check === "INS-01").map((f) => [f.rule, f.severity]), [["TO-DCL-2", "error"], ["TO-DCL-3", "warning"]]);
});

// ---- INS-06: the production patterns of the runbook (hooks F3, AE16) ----

test("INS-06: an item without the pattern shape, an example that answers wrong, a wildcard program, an example of another program", () => {
  const P = "## Commands that touch production";
  const first = "- `Bash(acmectl deploy * --env prod*)` · matches `acmectl deploy api --env prod` · not `acmectl deploy api --env staging`";
  expect(instance((d) => replace(d, R, first, "- `acmectl deploy --env prod`")), [["INS-06", R, lineIn(instance(() => {}), R, P) + 2, "warning"]]);
  expect(instance((d) => replace(d, R, "not `acmectl deploy api --env staging`", "not `acmectl deploy api --env prod`")), [["INS-06", R, 22, "warning"]]);
  expect(instance((d) => replace(d, R, "matches `acmectl deploy api --env prod`", "matches `acmectl deploy api --env staging`")), [["INS-06", R, 22, "warning"]]);
  const wild = expect(instance((d) => replace(d, R, "Bash(acmectl deploy * --env prod*)", "Bash(* --env prod*)")), [["INS-06", R, 22, "warning"]]);
  assert.match(wild.stdout, /starts with a \*/);
  expect(instance((d) => replace(d, R, "not `acmectl deploy api --env staging`", "not `ls`")), [["INS-06", R, 22, "warning"]]);
});

test("INS-06: a runbook without the section, or a section with no pattern", () => {
  expect(instance((d) => replace(d, R, "## Commands that touch production", "## Comandos de producción")), [["INS-06", R, 1, "warning"]]);
  expect(instance((d) => edit(d, R, (t) => t.replace(/(## Commands that touch production\n\n)[\s\S]*?(\n## |$)/, "$1Nothing here yet.\n$2"))), [["INS-06", R, 20, "warning"]]);
});

test("INS-06: a numbered list, an item that goes on over the next line, and a fence with a # comment", () => {
  const first = "- `Bash(acmectl deploy * --env prod*)` · matches `acmectl deploy api --env prod` · not `acmectl deploy api --env staging`";
  expect(instance((d) => replace(d, R, first, "1. `Bash(acmectl deploy * --env prod*)`\n   · matches `acmectl deploy api --env prod` · not `acmectl deploy api --env staging`")), []);
  expect(instance((d) => replace(d, R, first, "```sh\n# an example\nacmectl deploy api --env prod\n```\n\n" + first)), []);
  expect(instance((d) => replace(d, R, first, "1. `Bash(acmectl deploy *)` · matches `acmectl deploy api` · not `acmectl deploy api`")), [["INS-06", R, 22, "warning"]]);
});
