// One seeded mistake per STD check (F1). Each case asserts the exit code, the exact set of
// findings (check, file, line, severity, rule), and that the finding disappears when its
// check is removed, so every test is seen to fail without its check (TO-TST-2).
// Covers AE2, AE4, AE6 to AE10, AE12 and AE13 of docs/initiatives/validator/spec.md.

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { makeTree, runCli, findingsOf, replace, edit, TODAY } from "./helpers.mjs";
import { run, ALL_CHECKS } from "../../plugins/team-os/scripts/validate.mjs";

const W = "plugins/acme-core/standard/work.md";
const D = "plugins/acme-core/standard/declarations.md";
const B = "plugin/standard/backend.md";

const WRK1_STATE = "MUST · **State:** warn (since 2026-12-21)";
const WRK2_TITLE = "### TO-WRK-2 · Close with evidence";

/** A complete rule block, for cases that add one. */
function ruleBlock(id, title) {
  return [
    `### ${id} · ${title}`,
    "",
    "- **Rule:** It MUST be done.",
    "- **Why:** It was not done once (invented example, 2026-12-05).",
    "- **Strength:** MUST · **State:** warn (since 2026-12-21)",
    "- **Enforced by:** review",
    "- **Applies to:** all",
    "- **Debt:** none",
    "- **Exceptions:** none",
    "- **History:** Added 2026-12-21 (ADR 0009).",
    "",
  ].join("\n");
}

const header = (level, prefix) =>
  `# Extra\n\nLevel: ${level} · Prefix: ${prefix} · Owner: someone\nScope: extra.\n\n` +
  "The key words MUST, MUST NOT, SHOULD, SHOULD NOT and MAY in this document are to be interpreted as described in BCP 14 (RFC 2119, RFC 8174) when, and only when, they appear in all capitals.\n\n";

const companyUsesTo = (dir) => {
  replace(dir, B, "Prefix: ACME", "Prefix: TO");
  replace(dir, B, "### ACME-BE-1", "### TO-BE-1");
  replace(dir, B, "- **Varies:** TO-WRK-1, stricter: the worktree also carries the ticket.\n", "");
};

const cases = [
  { name: "an area file without the Level line", check: "STD-01", seed: (d) => replace(d, W, "Level: core · Prefix: TO · Owner: the Acme maintainer\n", ""), expect: [[W, 1]] },
  { name: "an unknown level", check: "STD-01", seed: (d) => replace(d, W, "Level: core", "Level: team"), expect: [[W, 3]] },
  { name: "an area file without the BCP 14 sentence", check: "STD-01", seed: (d) => edit(d, W, (t) => t.replace(/^The key words.*\n/m, "")), expect: [[W, 3]] },
  { name: "a missing field", check: "STD-02", seed: (d) => replace(d, W, "- **Debt:** none\n", ""), expect: [[W, 8, "TO-WRK-1"]] },
  { name: "an empty field", check: "STD-02", seed: (d) => replace(d, W, "- **Applies to:** all sessions", "- **Applies to:**"), expect: [[W, 14, "TO-WRK-1"]] },
  { name: "an unreadable Strength line", check: "STD-02", seed: (d) => replace(d, W, WRK1_STATE, "MUST, warn"), expect: [[W, 12, "TO-WRK-1"]] },
  { name: "an id with a leading zero", check: "STD-03", seed: (d) => replace(d, W, WRK2_TITLE, "### TO-WRK-02 · Close with evidence"), expect: [[W, 19, "TO-WRK-02"]] },
  { name: "an id whose prefix differs from the file's", check: "STD-03", seed: (d) => replace(d, W, WRK2_TITLE, "### TX-WRK-2 · Close with evidence"), expect: [[W, 19, "TX-WRK-2"]] },
  { name: "a repeated id", check: "STD-04", seed: (d) => replace(d, W, WRK2_TITLE, "### TO-WRK-1 · Close with evidence"), expect: [[W, 19, "TO-WRK-1"]] },
  { name: "a lowercase normative word", check: "STD-05", seed: (d) => replace(d, W, "work in its own worktree.", "work in its own worktree, and it must say so."), expect: [[W, 10, "TO-WRK-1"]] },
  {
    name: "a SHOULD in block",
    check: "STD-06",
    seed: (d) => {
      replace(d, W, "SHOULD · **State:** warn (since 2026-12-21)", "SHOULD · **State:** block (since 2026-12-21)");
      replace(d, W, "to build: a hook that asks for evidence", "guard: evidence-hook");
    },
    expect: [[W, 25, "TO-WRK-2"]],
  },
  {
    name: "a block state with no date",
    check: "STD-07",
    seed: (d) => {
      replace(d, W, WRK1_STATE, "MUST · **State:** block");
      replace(d, W, "- **Enforced by:** review", "- **Enforced by:** guard: worktree-check");
    },
    expect: [[W, 12, "TO-WRK-1"]],
  },
  { name: "a date later than today", check: "STD-07", seed: (d) => replace(d, W, WRK1_STATE, "MUST · **State:** warn (since 2027-01-15)"), expect: [[W, 12, "TO-WRK-1"]] },
  { name: "a malformed date", check: "STD-07", seed: (d) => replace(d, W, WRK1_STATE, "MUST · **State:** warn (since 2026-13-40)"), expect: [[W, 12, "TO-WRK-1"]] },
  { name: "an enforcer of no known kind", check: "STD-08", seed: (d) => replace(d, W, "- **Enforced by:** review", "- **Enforced by:** manual check"), expect: [[W, 13, "TO-WRK-1"]] },
  { name: "an enforcer that names nothing", check: "STD-08", seed: (d) => replace(d, W, "to build: a hook that asks for evidence", "to build:"), expect: [[W, 26, "TO-WRK-2"]] },
  { name: "a block rule enforced by review", check: "STD-09", seed: (d) => replace(d, W, WRK1_STATE, "MUST · **State:** block (since 2026-12-21)"), expect: [[W, 13, "TO-WRK-1"]] },
  { name: "a tombstone with no dated Retired line", check: "STD-10", seed: (d) => edit(d, W, (t) => t + "\n### TO-WRK-3 · Retired\n\n- **Retired:** soon. Replaced by TO-WRK-1.\n"), expect: [[W, 32, "TO-WRK-3"]] },
  {
    name: "a core rule that varies another",
    check: "STD-11",
    seed: (d) => replace(d, W, "- **Exceptions:** none\n- **History:** Added 2026-12-21 (ADR 0001).", "- **Exceptions:** none\n- **Varies:** TO-WRK-2, stricter.\n- **History:** Added 2026-12-21 (ADR 0001)."),
    expect: [[W, 17, "TO-WRK-1"]],
  },
  { name: "a variant of a core rule that does not exist", check: "STD-11", seed: (d) => replace(d, B, "**Varies:** TO-WRK-1", "**Varies:** TO-WRK-9"), expect: [[B, 17, "ACME-BE-1"]] },
  { name: "a variant of a rule of the same level", check: "STD-11", seed: (d) => replace(d, B, "**Varies:** TO-WRK-1", "**Varies:** ACME-BE-1"), expect: [[B, 17, "ACME-BE-1"]] },
  { name: "a variant that names no id", check: "STD-11", seed: (d) => replace(d, B, "**Varies:** TO-WRK-1, stricter: the worktree also carries the ticket.", "**Varies:** the core rule, stricter."), expect: [[B, 17, "ACME-BE-1"]] },
  { name: "a company level using the core prefix, while TO-DCL-1 is in warn", check: "STD-12", seed: companyUsesTo, expect: [[B, 3, "TO-DCL-1", "warning"]], code: 0 },
  {
    name: "a company level using the core prefix, once TO-DCL-1 is in block",
    check: "STD-12",
    seed: (d) => {
      companyUsesTo(d);
      replace(d, D, "MUST · **State:** warn (since 2026-12-21)", "MUST · **State:** block (since 2026-12-21)");
      replace(d, D, "to build: the validator checks the prefixes", "guard: the validator");
    },
    expect: [[B, 3, "TO-DCL-1", "error"]],
  },
  {
    name: "two levels sharing a prefix",
    check: "STD-12",
    seed: (d) => fs.writeFileSync(path.join(d, "plugin", "standard", "extra.md"), header("project", "ACME") + ruleBlock("ACME-EX-1", "Do the extra thing")),
    expect: [[B, 3, "TO-DCL-1", "warning"], ["plugin/standard/extra.md", 3, "TO-DCL-1", "warning"]],
    code: 0,
  },
  { name: "a stale index", check: "STD-13", reindex: false, seed: (d) => replace(d, W, WRK2_TITLE, "### TO-WRK-2 · Close with proof"), expect: [["plugins/acme-core/standard/index.json", 1]] },
  { name: "a missing index", check: "STD-13", reindex: false, seed: (d) => fs.rmSync(path.join(d, "plugins", "acme-core", "standard", "index.json")), expect: [["plugins/acme-core/standard/index.json", 1]] },
  { name: "a link to a file that does not exist", check: "STD-14", seed: (d) => replace(d, "README.md", "(plugin/standard/backend.md)", "(plugin/standard/frontend.md)"), expect: [["README.md", 7]] },
  { name: "a link whose case differs from the file's", check: "STD-14", seed: (d) => replace(d, "README.md", "(plugin/standard/backend.md)", "(plugin/standard/Backend.md)"), expect: [["README.md", 7]] },
  { name: "an absolute GitHub link to a missing file of this repository", check: "STD-14", seed: (d) => replace(d, "README.md", "standard/work.md)", "standard/missing.md)"), expect: [["README.md", 6]] },
  { name: "a link to an anchor that does not exist", check: "STD-15", seed: (d) => replace(d, "README.md", "#to-wrk-1--work-in-a-worktree", "#to-wrk-1--no-such-heading"), expect: [["README.md", 5]] },
  {
    name: "a standard folder with no area file",
    check: "STD-00",
    seed: (d) => {
      fs.rmSync(path.join(d, "plugin", "standard", "backend.md"));
      fs.rmSync(path.join(d, "plugin", "standard", "index.json"));
      replace(d, "README.md", "- The company standard: [backend.md](plugin/standard/backend.md).\n", "");
    },
    expect: [["plugin/standard", 1]],
  },
];

for (const c of cases) {
  test(`${c.check}: ${c.name}`, () => {
    const dir = makeTree({ seed: c.seed, reindex: c.reindex !== false });
    const r = runCli([dir, "--today", TODAY]);
    assert.equal(r.code, c.code ?? 1, r.stdout + r.stderr);

    const got = findingsOf(r.stdout).map((f) => ({ check: f.check, file: f.file, line: f.line, severity: f.severity }));
    const want = c.expect.map(([file, line, , severity]) => ({ check: c.check, file, line, severity: severity || "error" }));
    assert.deepEqual(got, want, r.stdout);

    for (const [, , rule] of c.expect) {
      if (rule) assert.ok(findingsOf(r.stdout).some((f) => f.message.includes(rule)), `the message names ${rule}:\n${r.stdout}`);
    }

    const without = run({ path: dir, format: "json", today: TODAY, writeIndex: false }, ALL_CHECKS.filter((k) => k.id !== c.check), {});
    assert.equal(without.findings.filter((f) => f.check === c.check).length, 0, "without its check, the mistake is not reported");
  });
}

test("STD-07: the same date passes once today is past it", () => {
  const dir = makeTree({ seed: (d) => replace(d, W, WRK1_STATE, "MUST · **State:** warn (since 2027-01-15)") });
  const r = runCli([dir, "--today", "2027-02-01"]);
  assert.equal(r.code, 0, r.stdout);
  assert.deepEqual(findingsOf(r.stdout), []);
});

test("STD-10: a dated tombstone passes", () => {
  const dir = makeTree({ seed: (d) => edit(d, W, (t) => t + "\n### TO-WRK-3 · Retired\n\n- **Retired:** 2026-12-20 (ADR 0004). Replaced by TO-WRK-1.\n") });
  const r = runCli([dir, "--today", TODAY]);
  assert.equal(r.code, 0, r.stdout);
  assert.match(fs.readFileSync(path.join(dir, "plugins", "acme-core", "standard", "index.json"), "utf8"), /"retired": "2026-12-20"/);
});

test("STD-14: without an origin remote, absolute GitHub links are skipped, and the run says so", () => {
  const dir = makeTree({ remote: null, seed: (d) => replace(d, "README.md", "standard/work.md)", "standard/missing.md)") });
  const r = runCli([dir, "--today", TODAY]);
  assert.equal(r.code, 0, r.stdout);
  assert.match(r.stdout, /absolute GitHub links not checked: no origin remote/);
});

test("STD-15: GitHub's -1 suffix for a repeated heading resolves", () => {
  const dir = makeTree({
    seed: (d) => {
      edit(d, "plugin/standard/README.md", (t) => t + "\n## Notes\n\nOne.\n\n## Notes\n\nTwo.\n");
      edit(d, "README.md", (t) => t + "- [The second notes](plugin/standard/README.md#notes-1).\n");
    },
  });
  const r = runCli([dir, "--today", TODAY]);
  assert.equal(r.code, 0, r.stdout);
});
