// The AMD checks: every change to a rule carries its record (ADR 0027).
// Each standard folder is compared with the same folder at the base, rules matched by id.
// Each check is { id, scope, criterion, severityFrom, needsBase, run(context) } and returns findings.
// Check ids and what triggers them: docs/initiatives/validator/phases/F3-amendments/PLAN.md.

import { parseId, isDate, toRule, historyEntries, hasApprover, comparableText, debtCount } from "../../lib/rules.mjs";

const finding = (check, file, line, message, rule) => ({ check, file, line, message, rule });
const OWNER_VERBS = ["Amended", "Promoted", "Re-frozen", "Redacted"];

/** Blocks of a parsed standard, by id: the first block of each valid id. */
function byId(areas) {
  const map = new Map();
  for (const { file, area } of areas) {
    for (const block of area.blocks) {
      if (!parseId(block.idText) || map.has(block.idText)) continue;
      map.set(block.idText, { file, block, rule: toRule(block, file) });
    }
  }
  return map;
}

/** Entries present more times in `now` than in `before`, as a list. */
function added(now, before) {
  const left = new Map();
  for (const e of before) left.set(e.text, (left.get(e.text) || 0) + 1);
  const out = [];
  for (const e of now) {
    const n = left.get(e.text) || 0;
    if (n > 0) left.set(e.text, n - 1);
    else out.push(e);
  }
  return out;
}

const historyOf = (block) => {
  const f = block.fields.get("History");
  return f ? historyEntries(f.value) : [];
};
const lineOf = (block, field) => (block.fields.get(field) ? block.fields.get(field).line : block.line);

/** Every comparison the AMD checks need, computed once per run. */
function compare(ctx) {
  if (ctx._amendments) return ctx._amendments;
  const pairs = [];
  for (const std of ctx.standards) {
    const atBase = ctx.baseStandards.get(std.dir);
    if (!atBase) continue;
    const now = byId(std.areas);
    const before = byId(atBase.areas);
    pairs.push({ std, now, before, nowFiles: new Set(std.areas.map((a) => a.file)) });
  }
  ctx._amendments = pairs;
  return pairs;
}

/** The entries that count as new for a rule present at the base and now. */
function newEntries(beforeBlock, nowBlock, today) {
  const before = historyOf(beforeBlock);
  const latest = before.map((e) => e.date).filter(isDate).sort().pop() || "0000-00-00";
  return added(historyOf(nowBlock), before).filter((e) => isDate(e.date) && e.date <= today && e.date >= latest);
}

const AMD01 = {
  id: "AMD-01",
  scope: "standard",
  criterion: "AE16",
  severityFrom: "contract",
  needsBase: true,
  run(ctx) {
    const out = [];
    for (const { now, before } of compare(ctx)) {
      for (const [id, b] of before) {
        const n = now.get(id);
        if (!n || b.block.tombstone !== n.block.tombstone) continue;
        if (comparableText(b.block) === comparableText(n.block)) continue;
        if (n.block.tombstone) {
          out.push(finding("AMD-01", n.file, n.block.line, `${id} is a tombstone, and tombstones do not change`, id));
        } else if (newEntries(b.block, n.block, ctx.today).length === 0) {
          out.push(finding("AMD-01", n.file, n.block.line, `${id} changed since ${ctx.base.ref}, but its History has no new dated entry`, id));
        }
      }
    }
    return out;
  },
};

const AMD02 = {
  id: "AMD-02",
  scope: "standard",
  criterion: "AE17",
  severityFrom: "contract",
  needsBase: true,
  run(ctx) {
    const out = [];
    for (const { std, now, before, nowFiles } of compare(ctx)) {
      for (const [id, b] of before) {
        if (now.has(id)) continue;
        const file = nowFiles.has(b.file) ? b.file : std.dir;
        out.push(finding("AMD-02", file, 1, `${id} was removed; a retired rule stays as a tombstone`, id));
      }
    }
    return out;
  },
};

const AMD03 = {
  id: "AMD-03",
  scope: "standard",
  criterion: "AE18",
  severityFrom: "contract",
  needsBase: true,
  run(ctx) {
    const out = [];
    for (const { now, before } of compare(ctx)) {
      for (const [id, b] of before) {
        const n = now.get(id);
        if (n && b.block.tombstone && !n.block.tombstone) out.push(finding("AMD-03", n.file, n.block.line, `${id} was retired and is a rule again; an id is never reused`, id));
      }
    }
    return out;
  },
};

const AMD04 = {
  id: "AMD-04",
  scope: "standard",
  criterion: "AE19",
  severityFrom: "contract",
  needsBase: true,
  run(ctx) {
    const out = [];
    for (const { now, before } of compare(ctx)) {
      for (const [id, n] of now) {
        const b = before.get(id);
        if (n.block.tombstone) {
          if (b && b.block.tombstone) continue;
          const retired = n.block.fields.get("Retired");
          if (!retired || !hasApprover(retired.value)) out.push(finding("AMD-04", n.file, lineOf(n.block, "Retired"), `${id} was retired without "approved by <who>" in its Retired line`, id));
          continue;
        }
        if (!b || b.block.tombstone) continue;
        for (const e of added(historyOf(n.block), historyOf(b.block))) {
          if (OWNER_VERBS.includes(e.verb) && !hasApprover(e.text)) {
            out.push(finding("AMD-04", n.file, lineOf(n.block, "History"), `${id}: the entry "${e.verb} ${e.date}" needs "approved by <who>"`, id));
          }
        }
      }
    }
    return out;
  },
};

const AMD05 = {
  id: "AMD-05",
  scope: "standard",
  criterion: "AE33",
  severityFrom: "contract",
  needsBase: true,
  run(ctx) {
    const out = [];
    for (const { now, before } of compare(ctx)) {
      for (const [id, n] of now) {
        if (before.has(id) || n.block.tombstone) continue;
        if (!historyOf(n.block).some((e) => e.verb === "Added" && isDate(e.date))) {
          out.push(finding("AMD-05", n.file, lineOf(n.block, "History"), `${id} is new, and its History has no "Added YYYY-MM-DD" entry`, id));
        }
      }
    }
    return out;
  },
};

const AMD06 = {
  id: "AMD-06",
  scope: "standard",
  criterion: "AE34",
  severityFrom: "contract",
  needsBase: true,
  run(ctx) {
    const out = [];
    for (const { now, before } of compare(ctx)) {
      for (const [id, n] of now) {
        const b = before.get(id);
        if (!b || b.block.tombstone || n.block.tombstone) continue;
        const fresh = newEntries(b.block, n.block, ctx.today).map((e) => e.verb);
        const need = (verb, field, what) => {
          if (!fresh.includes(verb)) out.push(finding("AMD-06", n.file, lineOf(n.block, field), `${id}: ${what}, which needs a new "${verb}" entry, approved`, id));
        };
        const was = b.rule;
        const is = n.rule;
        if (was.state === "warn" && is.state === "block") need("Promoted", "Strength", "the state went from warn to block");
        if (was.state === "block" && is.state === "warn") need("Amended", "Strength", "the state went from block to warn");
        if (was.strength === "MUST" && is.strength === "SHOULD") need("Amended", "Strength", "the strength went from MUST to SHOULD");
        const d0 = debtCount(b.block.fields.get("Debt") && b.block.fields.get("Debt").value);
        const d1 = debtCount(n.block.fields.get("Debt") && n.block.fields.get("Debt").value);
        if (d0 !== null && d1 !== null && d1 > d0) need("Re-frozen", "Debt", `the debt went from ${d0} to ${d1}`);
      }
    }
    return out;
  },
};

const AMD07 = {
  id: "AMD-07",
  scope: "standard",
  criterion: "AE34",
  severityFrom: "contract",
  needsBase: true,
  run(ctx) {
    const out = [];
    for (const { now, before } of compare(ctx)) {
      for (const [id, n] of now) {
        const b = before.get(id);
        if (!b || b.block.tombstone || n.block.tombstone) continue;
        const removed = added(historyOf(b.block), historyOf(n.block));
        if (!removed.length) continue;
        if (added(historyOf(n.block), historyOf(b.block)).some((e) => e.verb === "Redacted")) continue;
        out.push(finding("AMD-07", n.file, lineOf(n.block, "History"), `${id}: the entry "${removed[0].text}" was removed or rewritten; History only grows, except through an approved "Redacted" entry`, id));
      }
    }
    return out;
  },
};

export const checks = [AMD01, AMD02, AMD03, AMD04, AMD05, AMD06, AMD07];
