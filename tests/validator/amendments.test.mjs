// The AMD checks (F3): every change to a rule carries its record (ADR 0027).
// Each case commits a base, changes it, bumps the plugin and regenerates the index, then runs
// with --base HEAD. It asserts the exact set of findings, then the same case without its check.
// Covers AE16 to AE19, AE33 and AE34 of docs/initiatives/validator/spec.md.

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { makeTree, runCli, findingsOf, replace, edit, commitAll, gitIn, githubEvent, baseLine, TODAY } from "./helpers.mjs";
import { run, ALL_CHECKS } from "../../plugins/team-os/scripts/validate.mjs";
import { historyEntries, hasApprover, comparableText, debtCount, parseArea } from "../../plugins/team-os/lib/rules.mjs";

const W = "plugins/acme-core/standard/work.md";
const D = "plugins/acme-core/standard/declarations.md";
const STD = "plugins/acme-core/standard";
const WRK1_HISTORY = "- **History:** Added 2026-12-21 (ADR 0001).";
const WRK1_RULE = "Each session MUST work in its own worktree.";
const WRK1_STATE = "MUST · **State:** warn (since 2026-12-21)";
const TOMBSTONE = (id, retired) => `\n### ${id} · Retired\n\n- **Retired:** ${retired}\n`;

const lineIn = (dir, rel, needle) => {
  const t = fs.readFileSync(path.join(dir, rel), "utf8").replace(/\r\n/g, "\n");
  const i = t.indexOf(needle);
  assert.ok(i >= 0, `${rel} holds ${needle}`);
  return t.slice(0, i).split("\n").length;
};
const block = (dir, id) => {
  const t = fs.readFileSync(path.join(dir, W), "utf8");
  const start = t.indexOf(`### ${id} ·`);
  const next = t.indexOf("\n### ", start + 1);
  return t.slice(start, next < 0 ? t.length : next + 1);
};

/** A committed base, built from the clean fixture and an optional seed. */
function base(seed) {
  const dir = makeTree({ seed });
  commitAll(dir, "base");
  return dir;
}

/** Applies a change, bumps the plugin so PLG-01 stays quiet, and regenerates the indexes. */
function change(dir, fn) {
  fn(dir);
  edit(dir, "plugins/acme-core/.claude-plugin/plugin.json", (t) => t.replace('"version": "1.0.0"', '"version": "1.0.1"'));
  const r = runCli([dir, "--write-index", "--today", TODAY]);
  assert.notEqual(r.code, 2, r.stderr);
}

/** Runs against HEAD: the exact findings, then each finding's check removed in process. */
function expect(dir, expected, { env = {}, args = ["--base", "HEAD"] } = {}) {
  const r = runCli([dir, "--today", TODAY, ...args], env);
  const got = findingsOf(r.stdout).map((f) => [f.check, f.file, f.line]);
  assert.deepEqual(got, expected, r.stdout + r.stderr);
  assert.equal(r.code, expected.length ? 1 : 0, r.stdout + r.stderr);
  for (const check of new Set(expected.map((e) => e[0]))) {
    const without = run({ path: dir, format: "json", today: TODAY, writeIndex: false, base: "HEAD" }, ALL_CHECKS.filter((k) => k.id !== check), {});
    assert.equal(without.findings.filter((f) => f.check === check).length, 0, `without ${check}, it is not reported`);
  }
  return r;
}

// ---- The reader's helpers, in process ----

test("History entries start only at a verb and a date, at the start or after a sentence", () => {
  const v = 'Added 2026-12-21 (ADR 1). Amended 2026-12-22 by ADR 2, approved by Ana. Previously: "Added 2026-01-01 (x)". Tightened 2026-12-23 (ADR 3): it was Added 2026-12-21 before.';
  assert.deepEqual(historyEntries(v).map((e) => `${e.verb} ${e.date}`), ["Added 2026-12-21", "Amended 2026-12-22", "Tightened 2026-12-23"]);
  assert.match(historyEntries(v)[1].text, /Previously: "Added 2026-01-01 \(x\)"\.$/);
  assert.deepEqual(historyEntries("Added 2026-12-21 (x);  Edited\n2026-12-22 (editorial).").map((e) => e.text), ["Added 2026-12-21 (x);", "Edited 2026-12-22 (editorial)."]);
});

test("an approver is a named word after 'approved by'", () => {
  assert.equal(hasApprover("Amended 2026-12-21, approved by Ana."), true);
  assert.equal(hasApprover("approved by the owner"), true);
  for (const bad of ["Amended 2026-12-21.", "approved by <who>", "approved by {{owner}}", "approved by ."]) assert.equal(hasApprover(bad), false, bad);
});

test("the compared text leaves out Exceptions and Debt, and trailing whitespace", () => {
  const a = parseArea("### TO-X-1 · T\n\n- **Rule:** R  \n- **Debt:** none\n- **Exceptions:** none\n  - more\n- **History:** Added 2026-12-21.\n\n").blocks[0];
  const b = parseArea("### TO-X-1 · T\n\n- **Rule:** R\n- **Debt:** 4 on 2026-12-01\n- **Exceptions:** `a.py`: why\n- **History:** Added 2026-12-21.\n").blocks[0];
  assert.equal(comparableText(a), comparableText(b));
  assert.equal(debtCount("none"), 0);
  assert.equal(debtCount("12 on 2026-12-01, frozen in `.team-os/debt/X.txt`"), 12);
  assert.equal(debtCount("unknown"), null);
});

// ---- AMD-01 ----

test("AMD-01: a changed rule needs a new entry", () => {
  const dir = base();
  change(dir, (d) => replace(d, W, WRK1_RULE, "Each session MUST work in a worktree of its own."));
  expect(dir, [["AMD-01", W, 8]]);
});

test("AMD-01: an Edited or a Tightened entry records the change", () => {
  for (const entry of ["Edited 2026-12-21 (editorial).", "Tightened 2026-12-21 (ADR 9): also named."]) {
    const dir = base();
    change(dir, (d) => {
      replace(d, W, WRK1_RULE, "Each session MUST work in a worktree of its own.");
      replace(d, W, WRK1_HISTORY, `${WRK1_HISTORY} ${entry}`);
    });
    expect(dir, []);
  }
});

test("AMD-01: trailing whitespace, CRLF and a moved rule are no change; a reordered field is", () => {
  const ws = base();
  change(ws, (d) => replace(d, W, WRK1_RULE, `${WRK1_RULE}   `));
  expect(ws, []);

  const crlf = base();
  change(crlf, (d) => edit(d, W, (t) => t.replace(/\r?\n/g, "\r\n")));
  expect(crlf, []);

  const moved = base();
  change(moved, (d) => {
    const b = block(d, "TO-WRK-2");
    edit(d, W, (t) => t.replace(b, ""));
    edit(d, D, (t) => t + "\n" + b);
  });
  expect(moved, []);

  const reordered = base();
  change(reordered, (d) => replace(d, W, "- **Enforced by:** review\n- **Applies to:** all sessions\n", "- **Applies to:** all sessions\n- **Enforced by:** review\n"));
  expect(reordered, [["AMD-01", W, 8]]);
});

test("AMD-01: a rule moved and edited, with no entry, still fails", () => {
  const dir = base();
  change(dir, (d) => {
    const b = block(d, "TO-WRK-2");
    edit(d, W, (t) => t.replace(b, ""));
    edit(d, D, (t) => t + "\n" + b.replace("SHOULD close with", "SHOULD always close with"));
  });
  expect(dir, [["AMD-01", D, lineIn(dir, D, "### TO-WRK-2")]]);
});

test("AMD-01: an added exception and a lower debt count need no entry", () => {
  const exception = base();
  change(exception, (d) => replace(d, W, "- **Exceptions:** none\n- **History:** Added 2026-12-21 (ADR 0001).", "- **Exceptions:** `src/legacy.py`: shared folder, ADR 9, until 2027-06-30\n- **History:** Added 2026-12-21 (ADR 0001)."));
  expect(exception, []);

  const debt = base((d) => replace(d, W, "- **Debt:** none\n- **Exceptions:** none\n- **History:** Added 2026-12-21 (ADR 0001).", "- **Debt:** 5 on 2026-12-01, frozen in `.team-os/debt/TO-WRK-1.txt`\n- **Exceptions:** none\n- **History:** Added 2026-12-21 (ADR 0001)."));
  change(debt, (d) => replace(d, W, "5 on 2026-12-01", "3 on 2026-12-21"));
  expect(debt, []);
});

test("AMD-01: a new entry dated after today, before the base's latest entry, or impossible does not count", () => {
  for (const date of ["2026-12-22", "2026-12-20", "2026-13-01"]) {
    const dir = base();
    change(dir, (d) => {
      replace(d, W, WRK1_RULE, "Each session MUST work in a worktree of its own.");
      replace(d, W, WRK1_HISTORY, `${WRK1_HISTORY} Edited ${date} (editorial).`);
    });
    expect(dir, [["AMD-01", W, 8]]);
  }
});

test("AMD-01: entries are counted per rule", () => {
  const dir = base();
  change(dir, (d) => {
    replace(d, W, "SHOULD close with", "SHOULD always close with");
    replace(d, W, WRK1_HISTORY, `${WRK1_HISTORY} Edited 2026-12-21 (editorial).`);
  });
  expect(dir, [["AMD-01", W, 19]]);
});

test("AMD-01: a tombstone does not change", () => {
  const dir = base((d) => edit(d, W, (t) => t + TOMBSTONE("TO-WRK-3", "2026-12-20 (ADR 4), approved by Ana. Gone.")));
  change(dir, (d) => replace(d, W, "Gone.", "Gone for good."));
  expect(dir, [["AMD-01", W, 32]]);
});

// ---- AMD-02 and AMD-03 ----

test("AMD-02: a removed rule fails; its tombstone passes", () => {
  const removed = base();
  change(removed, (d) => edit(d, W, (t) => t.replace(block(d, "TO-WRK-2"), "")));
  expect(removed, [["AMD-02", W, 1]]);

  const retired = base();
  change(retired, (d) => edit(d, W, (t) => t.replace(block(d, "TO-WRK-2"), TOMBSTONE("TO-WRK-2", "2026-12-21 (ADR 9), approved by Ana. Merged into TO-WRK-1.").slice(1))));
  expect(retired, []);
});

test("AMD-02: a removed tombstone fails, and a removed area file fails at its folder", () => {
  const tomb = base((d) => edit(d, W, (t) => t + TOMBSTONE("TO-WRK-3", "2026-12-20 (ADR 4), approved by Ana. Gone.")));
  change(tomb, (d) => edit(d, W, (t) => t.replace(TOMBSTONE("TO-WRK-3", "2026-12-20 (ADR 4), approved by Ana. Gone."), "\n")));
  expect(tomb, [["AMD-02", W, 1]]);

  const file = base();
  change(file, (d) => {
    fs.rmSync(path.join(d, D));
    replace(d, `${STD}/README.md`, "- [Declarations](declarations.md).\n", "");
  });
  expect(file, [["AMD-02", STD, 1]]);
});

test("AMD-02: a renamed rule leaves its old id behind", () => {
  const dir = base();
  change(dir, (d) => replace(d, W, "### TO-WRK-2 · Close with evidence", "### TO-WRK-3 · Close with evidence"));
  expect(dir, [["AMD-02", W, 1]]);
});

test("AMD-03: a retired id is never a rule again", () => {
  const dir = base((d) => edit(d, W, (t) => t + TOMBSTONE("TO-WRK-3", "2026-12-20 (ADR 4), approved by Ana. Gone.")));
  change(dir, (d) => edit(d, W, (t) => t.replace(TOMBSTONE("TO-WRK-3", "2026-12-20 (ADR 4), approved by Ana. Gone."), "\n" + block(d, "TO-WRK-2").replace("TO-WRK-2", "TO-WRK-3"))));
  expect(dir, [["AMD-03", W, 32]]);
});

// ---- AMD-04 ----

const ownerCases = [
  ["Amended", (d, approver) => {
    replace(d, W, WRK1_RULE, "Each session SHOULD work in its own worktree, and MUST name it.");
    replace(d, W, WRK1_HISTORY, `${WRK1_HISTORY} Amended 2026-12-21 by ADR 9${approver}. Previously: "Each session MUST work in its own worktree."`);
  }],
  ["Promoted", (d, approver) => {
    replace(d, W, WRK1_STATE, "MUST · **State:** block (since 2026-12-21)");
    replace(d, W, "- **Enforced by:** review", "- **Enforced by:** guard: worktree-check");
    replace(d, W, WRK1_HISTORY, `${WRK1_HISTORY} Promoted 2026-12-21${approver}.`);
  }],
  ["Re-frozen", (d, approver) => {
    replace(d, W, "- **Debt:** none\n- **Exceptions:** none\n- **History:** Added 2026-12-21 (ADR 0001).", `- **Debt:** 2 on 2026-12-21, frozen in \`.team-os/debt/TO-WRK-1.txt\`\n- **Exceptions:** none\n- **History:** Added 2026-12-21 (ADR 0001). Re-frozen 2026-12-21${approver}: two old scripts.`);
  }],
  ["Redacted", (d, approver) => {
    replace(d, W, WRK1_HISTORY, `- **History:** Added 2026-12-21 (an invented decision). Redacted 2026-12-21${approver}: a name was removed.`);
  }],
];
for (const [verb, apply] of ownerCases) {
  test(`AMD-04: a ${verb} entry needs an approver`, () => {
    const without = base();
    change(without, (d) => apply(d, ""));
    expect(without, [["AMD-04", W, 17]]);
    const placeholder = base();
    change(placeholder, (d) => apply(d, ", approved by <who>"));
    expect(placeholder, [["AMD-04", W, 17]]);
    const withIt = base();
    change(withIt, (d) => apply(d, ", approved by Ana"));
    expect(withIt, []);
  });
}

test("AMD-04: a new tombstone, from a rule or from nothing, needs an approver", () => {
  const fromRule = base();
  change(fromRule, (d) => edit(d, W, (t) => t.replace(block(d, "TO-WRK-2"), TOMBSTONE("TO-WRK-2", "2026-12-21 (ADR 9). Merged into TO-WRK-1.").slice(1))));
  expect(fromRule, [["AMD-04", W, 21]]);

  const fromNothing = base();
  change(fromNothing, (d) => edit(d, W, (t) => t + TOMBSTONE("TO-WRK-7", "2026-12-21 (ADR 9). Never used.")));
  expect(fromNothing, [["AMD-04", W, 34]]);
});

// ---- AMD-05 ----

test("AMD-05: a new rule needs an Added entry", () => {
  const add = (history) => (d) => edit(d, W, (t) => t + "\n" + block(d, "TO-WRK-2").replace("TO-WRK-2", "TO-WRK-3").replace("Added 2026-12-21 (ADR 0002).", history));
  const without = base();
  change(without, add("Introduced 2026-12-21 (ADR 9)."));
  expect(without, [["AMD-05", W, lineIn(without, W, "- **History:** Introduced")]]);
  const withIt = base();
  change(withIt, add("Added 2026-12-21 (ADR 9)."));
  expect(withIt, []);
});

// ---- AMD-06 and AMD-07 ----

test("AMD-06: a change a machine can classify needs its entry", () => {
  const promote = base();
  change(promote, (d) => {
    replace(d, W, WRK1_STATE, "MUST · **State:** block (since 2026-12-21)");
    replace(d, W, "- **Enforced by:** review", "- **Enforced by:** guard: worktree-check");
    replace(d, W, WRK1_HISTORY, `${WRK1_HISTORY} Edited 2026-12-21 (editorial).`);
  });
  expect(promote, [["AMD-06", W, 12]]);

  const weaker = base();
  change(weaker, (d) => {
    replace(d, W, WRK1_STATE, "SHOULD · **State:** warn (since 2026-12-21)");
    replace(d, W, WRK1_RULE, "Each session SHOULD work in its own worktree.");
    replace(d, W, WRK1_HISTORY, `${WRK1_HISTORY} Edited 2026-12-21 (editorial).`);
  });
  expect(weaker, [["AMD-06", W, 12]]);

  const demote = base((d) => {
    replace(d, W, WRK1_STATE, "MUST · **State:** block (since 2026-12-21)");
    replace(d, W, "- **Enforced by:** review", "- **Enforced by:** guard: worktree-check");
  });
  change(demote, (d) => {
    replace(d, W, "MUST · **State:** block (since 2026-12-21)", WRK1_STATE);
    replace(d, W, WRK1_HISTORY, `${WRK1_HISTORY} Edited 2026-12-21 (editorial).`);
  });
  expect(demote, [["AMD-06", W, 12]]);

  const debt = base((d) => replace(d, W, "- **Debt:** none\n- **Exceptions:** none\n- **History:** Added 2026-12-21 (ADR 0001).", "- **Debt:** 2 on 2026-12-01, frozen in `.team-os/debt/TO-WRK-1.txt`\n- **Exceptions:** none\n- **History:** Added 2026-12-21 (ADR 0001)."));
  change(debt, (d) => replace(d, W, "2 on 2026-12-01", "3 on 2026-12-21"));
  expect(debt, [["AMD-06", W, 15]]);
});

test("AMD-07: History only grows, except through an approved Redacted entry", () => {
  const rewritten = base();
  change(rewritten, (d) => replace(d, W, WRK1_HISTORY, "- **History:** Added 2026-12-21 (ADR 0011)."));
  expect(rewritten, [["AMD-07", W, 17]]);

  const redacted = base();
  change(redacted, (d) => replace(d, W, WRK1_HISTORY, "- **History:** Added 2026-12-21 (an invented decision). Redacted 2026-12-21, approved by Ana: a name was removed."));
  expect(redacted, []);
});

// ---- Without a base, and in CI ----

test("without a base, the seven AMD checks are named as skipped", () => {
  const r = runCli([makeTree(), "--today", TODAY]);
  assert.equal(r.code, 0);
  assert.match(baseLine(r.stdout), /AMD-01, AMD-02, AMD-03, AMD-04, AMD-05, AMD-06, AMD-07(, [A-Z]+-\d+)* skipped$/);
});

test("in CI, a pull request base fires AMD-01", () => {
  const dir = base();
  const sha = gitIn(dir, "rev-parse", "HEAD");
  change(dir, (d) => replace(d, W, WRK1_RULE, "Each session MUST work in a worktree of its own."));
  commitAll(dir, "change without an entry");
  expect(dir, [["AMD-01", W, 8]], { env: githubEvent("pull_request", { pull_request: { base: { sha } } }), args: [] });
});
