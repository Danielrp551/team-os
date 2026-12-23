// The REP, EXC and DEBT checks (F5): an adopted repository. Written before the checks.
// Seeded cases assert the exact set of findings with their severity, then disappear without
// their check (TO-TST-2).
// Covers AE10 and AE23 to AE29 of docs/initiatives/validator/spec.md.

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { makeTree, runCli, findingsOf, replace, edit, commitAll, cleanEnv, baseLine, REPOSITORY, VALIDATOR, TODAY } from "./helpers.mjs";
import { run, ALL_CHECKS } from "../../plugins/team-os/scripts/validate.mjs";

const A = "AGENTS.md";
const C = "CLAUDE.md";
const S = ".claude/settings.json";
const J = ".team-os/adoption.json";
const API = "docs/standard/api.md";
const LEGACY = "src/legacy.py";
const APP = "src/app.py";
const DEBT = ".team-os/debt/SHOP-API-1.txt";
const PEM = "Read(./config/*.pem)";

const repo = (seed) => makeTree({ from: REPOSITORY, seed, remote: "https://github.com/acme-org/acme-shop.git" });
const write = (dir, rel, text) => {
  fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  fs.writeFileSync(path.join(dir, rel), text);
};
const lineIn = (dir, rel, needle) => {
  const t = fs.readFileSync(path.join(dir, rel), "utf8").replace(/\r\n/g, "\n");
  const i = t.indexOf(needle);
  assert.ok(i >= 0, `${rel} holds ${needle}`);
  return t.slice(0, i).split("\n").length;
};

/** Exact findings [check, file, line, severity] in any order, the exit code, and each check seen to matter. */
function expect(dir, expected, { args = [], env = {} } = {}) {
  const r = runCli([dir, "--today", TODAY, ...args], env);
  const key = (f) => f.join("|");
  const got = findingsOf(r.stdout).map((f) => [f.check, f.file, f.line, f.severity]);
  assert.deepEqual(got.map(key).sort(), expected.map(key).sort(), r.stdout + r.stderr);
  assert.equal(r.code, expected.some((e) => e[3] === "error") ? 1 : 0, r.stdout + r.stderr);
  const base = args.includes("--base") ? args[args.indexOf("--base") + 1] : null;
  for (const check of new Set(expected.map((e) => e[0]))) {
    const without = run({ path: dir, format: "json", today: TODAY, writeIndex: false, base }, ALL_CHECKS.filter((k) => k.id !== check), {});
    assert.equal(without.findings.filter((f) => f.check === check).length, 0, `without ${check}, it is not reported`);
  }
  return r;
}

// ---- The clean repository ----

test("the clean Acme shop passes, naming the repository and its project standard", () => {
  const r = expect(repo(), []);
  assert.match(r.stdout.split("\n")[0], /standard \(docs\/standard\)/);
  assert.match(r.stdout.split("\n")[0], /repository \(\.\)/);
  assert.match(r.stdout, /^repository: basic, 0 errors, 0 warnings$/m);
});

test("the same repository with CRLF in every text file passes", () => {
  const dir = repo((d) => {
    const walk = (rel) => {
      for (const e of fs.readdirSync(path.join(d, rel), { withFileTypes: true })) {
        if (e.name === ".git") continue;
        const r = path.join(rel, e.name);
        if (e.isDirectory()) walk(r);
        else fs.writeFileSync(path.join(d, r), fs.readFileSync(path.join(d, r), "utf8").replace(/\r?\n/g, "\r\n"));
      }
    };
    walk("");
  });
  expect(dir, []);
});

test("the validator run from another folder finds the core rules through its own path", () => {
  const dir = repo();
  const r = spawnSync(process.execPath, [VALIDATOR, dir, "--today", TODAY], { encoding: "utf8", cwd: os.tmpdir(), env: cleanEnv() });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(findingsOf(r.stdout), []);
});

// ---- The block (REP-01, REP-02) ----

test("REP-01: a block with no end, or without a required line, warns by its rule", () => {
  expect(repo((d) => replace(d, A, "<!-- team-os:end -->\n", "")), [["REP-01", A, 7, "warning"]]);
  const r = expect(repo((d) => replace(d, A, "- **Git identity for commits:** shop-bot@example.invalid (TO-DCL-3)\n", "")), [["REP-01", A, 7, "warning"]]);
  assert.match(r.stdout, /TO-DCL-3/);
});

test("REP-01: a second block, and a block only inside a code fence", () => {
  const second = repo((d) => edit(d, A, (t) => t + "\n<!-- team-os:begin -->\n<!-- team-os:end -->\n"));
  expect(second, [["REP-01", A, lineIn(second, A, "More project notes") + 2, "warning"]]);
  expect(repo((d) => edit(d, A, (t) => t.replace("<!-- team-os:begin -->", "```\n<!-- team-os:begin -->").replace("<!-- team-os:end -->", "<!-- team-os:end -->\n```"))), [["REP-01", A, 8, "warning"]]);
});

test("REP-01: a repository without code needs no verification policy or configuration module", () => {
  const dir = repo((d) => {
    fs.rmSync(path.join(d, "src"), { recursive: true });
    replace(d, A, "- **Verification policy:** tests run in CI only, and the verdict is the CI job (TO-DCL-5)\n- **Configuration module:** `src/config.py` (TO-DCL-7)\n", "");
    edit(d, API, (t) => t.replace(/- \*\*Exceptions:\*\*\n  - [^\n]*\n/, "- **Exceptions:** none\n"));
  });
  expect(dir, []);
});

test("REP-02: a placeholder and an empty value; ${{ }} and project none pass", () => {
  expect(repo((d) => replace(d, A, "shop-bot@example.invalid", "{{email}}")), [["REP-02", A, 11, "warning"]]);
  expect(repo((d) => replace(d, A, "- **Review:** `REVIEW.md` at the root (TO-DCL-10)", "- **Review:** (TO-DCL-10)")), [["REP-02", A, 14, "warning"]]);
  expect(repo((d) => replace(d, A, "the verdict is the CI job", "the verdict is the CI job at ${{ github.sha }}")), []);
  expect(repo((d) => {
    replace(d, A, "project `docs/standard/`", "project none");
    replace(d, LEGACY, "    # team-os-exception: SHOP-API-1 reason=\"the shared legacy client\" decision=ADR-3 until=2027-06-30\n", "");
    fs.rmSync(path.join(d, DEBT));
  }), []);
});

// ---- CLAUDE.md (REP-03) ----

test("REP-03: CLAUDE.md starts with the import; none at all, a BOM and trailing spaces pass", () => {
  expect(repo((d) => replace(d, C, "@AGENTS.md", "# Claude\n\n@AGENTS.md")), [["REP-03", C, 1, "error"]]);
  expect(repo((d) => fs.rmSync(path.join(d, C))), []);
  expect(repo((d) => replace(d, C, "@AGENTS.md", "\uFEFF@AGENTS.md   ")), []);
});

// ---- Settings and adoption (REP-04, REP-05, REP-09) ----

test("REP-04 and REP-05: settings missing, without language, unreadable, or without a deny rule", () => {
  const missing = expect(repo((d) => fs.rmSync(path.join(d, S))), [["REP-04", S, 1, "warning"], ...Array(5).fill(["REP-05", S, 1, "warning"])]);
  assert.match(missing.stdout, /TO-SEC-2|deny/);
  expect(repo((d) => replace(d, S, '"language": "spanish",\n', "")), [["REP-04", S, 1, "warning"]]);
  expect(repo((d) => write(d, S, "{ not json")), [["REP-04", S, 1, "warning"]]);
  expect(repo((d) => replace(d, S, `,\n      "${PEM}"`, "")), [["REP-05", S, 1, "warning"]]);
  expect(repo((d) => replace(d, S, '"Read(./.env)"', '"Read(.env)"')), []);
});

test("REP-09: no adoption record, or an empty deny list", () => {
  expect(repo((d) => fs.rmSync(path.join(d, J))), [["REP-09", J, 1, "error"]]);
  expect(repo((d) => edit(d, J, (t) => t.replace(/"deny": \[[\s\S]*?\]/, '"deny": []'))), [["REP-09", J, 1, "error"]]);
});

test("REP-09: shared branches that are not a list of names; REP-10: an adoption without them warns", () => {
  for (const bad of ['"main"', '["main", 3]', '[""]']) {
    expect(repo((d) => replace(d, J, '["main", "release/*"]', bad)), [["REP-09", J, 1, "error"]]);
  }
  expect(repo((d) => replace(d, J, ',\n    "sharedBranches": ["main", "release/*"]', "")), [["REP-10", J, 1, "warning"]]);
  expect(repo((d) => replace(d, J, '["main", "release/*"]', "[]")), []);
});

// ---- REVIEW.md, .gitignore, managed files (REP-06, REP-07, REP-08) ----

test("REP-06: no REVIEW.md, and REP-08 for the managed file that is gone", () => {
  expect(repo((d) => fs.rmSync(path.join(d, "REVIEW.md"))), [["REP-06", A, 7, "warning"], ["REP-08", J, 1, "warning"]]);
});

test("REP-07: each personal file must be ignored; other patterns that ignore it pass", () => {
  expect(repo((d) => replace(d, ".gitignore", "CLAUDE.local.md\n", "")), [["REP-07", ".gitignore", 1, "warning"]]);
  expect(repo((d) => replace(d, ".gitignore", ".claude/settings.local.json\n", "")), [["REP-07", ".gitignore", 1, "warning"]]);
  expect(repo((d) => write(d, ".gitignore", "*.local.md\n/.claude/settings.local.json\n")), []);
});

// TO-TST-10: the verdict on what the repository shares cannot depend on the machine or the person.
test("REP-07 (TO-TST-10): a clone's own exclude file does not count", () => {
  expect(repo((d) => {
    replace(d, ".gitignore", "CLAUDE.local.md\n", "");
    fs.mkdirSync(path.join(d, ".git", "info"), { recursive: true });
    fs.appendFileSync(path.join(d, ".git", "info", "exclude"), "CLAUDE.local.md\n");
  }), [["REP-07", ".gitignore", 1, "warning"]]);
});

test("REP-07 (TO-TST-10): a person's global excludes and git template do not count", () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "team-os-gitconfig-"));
  const slash = (p) => p.replace(/\\/g, "/");
  fs.writeFileSync(path.join(home, "ignore"), "CLAUDE.local.md\n");
  fs.mkdirSync(path.join(home, "template", "info"), { recursive: true });
  fs.writeFileSync(path.join(home, "template", "info", "exclude"), "CLAUDE.local.md\n");
  const config = path.join(home, "gitconfig");
  fs.writeFileSync(config, `[core]\n\texcludesFile = ${slash(path.join(home, "ignore"))}\n[init]\n\ttemplateDir = ${slash(path.join(home, "template"))}\n`);
  expect(repo((d) => replace(d, ".gitignore", "CLAUDE.local.md\n", "")), [["REP-07", ".gitignore", 1, "warning"]], { env: { GIT_CONFIG_GLOBAL: config } });
});

test("REP-07 (TO-TST-10): a pattern that matches only when case is ignored does not count", () => {
  expect(repo((d) => replace(d, ".gitignore", "CLAUDE.local.md\n", "claude.local.md\n")), [["REP-07", ".gitignore", 1, "warning"]]);
});

test("REP-08: an edited managed file warns; CRLF is no drift", () => {
  expect(repo((d) => edit(d, "REVIEW.md", (t) => t + "- Also the database.\n")), [["REP-08", "REVIEW.md", 1, "warning"]]);
  expect(repo((d) => edit(d, "REVIEW.md", (t) => t.replace(/\r?\n/g, "\r\n"))), []);
});

// ---- Exceptions (EXC) ----

const MARK = 'team-os-exception: SHOP-API-1 reason="the shared legacy client" decision=ADR-3 until=2027-06-30';
test("EXC-01: a marker without a reason, and a core rule's marker without a decision", () => {
  expect(repo((d) => replace(d, LEGACY, ' reason="the shared legacy client"', "")), [["EXC-01", LEGACY, 4, "error"]]);
  expect(repo((d) => replace(d, APP, " decision=ADR-4", "")), [["EXC-01", APP, 2, "error"]]);
});

test("EXC-02: a marker whose id does not exist; a company-prefix id passes", () => {
  expect(repo((d) => replace(d, LEGACY, "SHOP-API-1 reason", "SHOP-API-9 reason")), [["EXC-02", LEGACY, 4, "error"], ["EXC-04", API, 16, "error"]]);
  expect(repo((d) => replace(d, APP, "TO-COD-1 reason", "<ID> reason")), [["EXC-02", APP, 2, "error"]]);
  expect(repo((d) => replace(d, APP, "TO-COD-1 reason", "ACME-BE-7 reason")), []);
});

test("EXC-03 and EXC-04: the marker and the project rule's list must agree", () => {
  expect(repo((d) => replace(d, API, "`src/legacy.py`", "`src/other.py`")), [["EXC-03", LEGACY, 4, "error"], ["EXC-04", API, 16, "error"]]);
  expect(repo((d) => replace(d, LEGACY, `    # ${MARK}\n`, "")), [["EXC-04", API, 16, "error"]]);
});

test("EXC-05: an expired exception", () => {
  expect(repo((d) => replace(d, LEGACY, "until=2027-06-30", "until=2026-12-01")), [["EXC-05", LEGACY, 4, "error"]]);
});

test("markers in markdown, in binary files and in ignored files are not read", () => {
  const dir = repo((d) => {
    write(d, "README.md", "Example: `team-os-exception: NOPE-1`\n");
    fs.writeFileSync(path.join(d, "image.bin"), Buffer.concat([Buffer.from([0, 1, 2]), Buffer.from(" team-os-exception: NOPE-2\n")]));
    edit(d, ".gitignore", (t) => t + "generated/\n");
    write(d, "generated/out.py", "# team-os-exception: NOPE-3\n");
  });
  expect(dir, []);
});

// ---- Debt (DEBT) ----

test("DEBT-01: a debt file that grew against the base, with DEBT-03 for the count", () => {
  const dir = repo();
  commitAll(dir, "base");
  edit(dir, DEBT, (t) => t + "src/app.py other(order_id)\n");
  expect(dir, [["DEBT-01", DEBT, 1, "error"], ["DEBT-03", API, 15, "error"]], { args: ["--base", "HEAD"] });
});

test("DEBT-01 is skipped without a base", () => {
  const dir = repo((d) => edit(d, DEBT, (t) => t + "src/app.py other(order_id)\n"));
  const r = runCli([dir, "--today", TODAY]);
  assert.match(baseLine(r.stdout), /DEBT-01/);
  assert.deepEqual(findingsOf(r.stdout).map((f) => f.check), ["DEBT-03"]);
});

test("DEBT-02: an expired or malformed until; never passes", () => {
  expect(repo((d) => replace(d, DEBT, "until=2027-03-31", "until=2026-12-01")), [["DEBT-02", DEBT, 3, "error"]]);
  expect(repo((d) => replace(d, DEBT, "until=2027-03-31", "until=2026-13-01")), [["DEBT-02", DEBT, 3, "error"]]);
  expect(repo((d) => replace(d, DEBT, "until=2027-03-31", "until=never")), []);
});

test("DEBT-03: a wrong count, and a debt file that names no known rule; a core rule's debt is read for until", () => {
  expect(repo((d) => replace(d, API, "- **Debt:** 2 on", "- **Debt:** 3 on")), [["DEBT-03", API, 15, "error"]]);
  expect(repo((d) => write(d, ".team-os/debt/SHOP-API-9.txt", "src/app.py show(order_id)\n")), [["DEBT-03", ".team-os/debt/SHOP-API-9.txt", 1, "error"]]);
  expect(repo((d) => write(d, ".team-os/debt/TO-COD-1.txt", "src/app.py show(order_id) until=2026-12-01\n")), [["DEBT-02", ".team-os/debt/TO-COD-1.txt", 1, "error"]]);
});

// ---- Prefixes (STD-12) ----

test("STD-12: a project prefix equal to the company's", () => {
  expect(repo((d) => replace(d, J, '"prefix": "ACME"', '"prefix": "SHOP"')), [["STD-12", API, 3, "warning"]]);
});

test("REP-09: production patterns of the wrong shape, or whose examples answer wrong; REP-10 names each missing field", () => {
  expect(repo((d) => replace(d, J, '"pattern": "Bash(acmectl deploy * --env prod*)"', '"pattern": "acmectl deploy"')), [["REP-09", J, 1, "error"]]);
  expect(repo((d) => replace(d, J, '"notMatches": "acmectl deploy api --env staging"', '"notMatches": "acmectl deploy api --env prod"')), [["REP-09", J, 1, "error"]]);
  expect(repo((d) => replace(d, J, '"production": [', '"production": [ 3,')), [["REP-09", J, 1, "error"]]);
  const r = expect(repo((d) => edit(d, J, (t) => t.replace(/,\n    "production": \[[\s\S]*?\n    \]/, ""))), [["REP-10", J, 1, "warning"]]);
  assert.match(r.stdout, /company\.production/);
});
