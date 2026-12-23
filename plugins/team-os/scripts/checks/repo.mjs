// The REP, EXC and DEBT checks: an adopted repository, its exceptions and its debt.
// Each check is { id, scope, criterion, severityFrom, run(context) } and returns findings.
// severityFrom "finding" means each finding takes the state of the rule it names;
// "warning" means the finding is always a warning.
// Check ids and what triggers them: docs/initiatives/validator/phases/F5-repo/PLAN.md.

import crypto from "node:crypto";
import { parseId, isDate, toRule, debtCount } from "../../lib/rules.mjs";
import { normalize } from "../../lib/markdown.mjs";
import { BLOCK_LINES, markers, debtEntries, exceptionFiles } from "../../lib/repo.mjs";

const A = "AGENTS.md";
const S = ".claude/settings.json";
const J = ".team-os/adoption.json";
import { entryProblems } from "../../lib/production.mjs";
const finding = (check, file, line, message, rule = null) => ({ check, file, line, message, rule });
const normDeny = (r) => String(r).trim().replace(/^Read\(\.\//, "Read(");

/** The project's own rules, by id: { rule, block, file }. */
function projectRules(ctx) {
  const map = new Map();
  for (const std of ctx.standards) {
    if (std.level !== "project") continue;
    for (const { file, area } of std.areas) {
      for (const block of area.blocks) {
        if (parseId(block.idText) && !block.tombstone && !map.has(block.idText)) map.set(block.idText, { rule: toRule(block, file), block, file });
      }
    }
  }
  return map;
}

const companyPrefix = (ctx) => {
  const a = ctx.repo && ctx.repo.adoption;
  return a && a.company && typeof a.company.prefix === "string" ? a.company.prefix : null;
};

/** Whether an id names a rule the repository can know: the core's, the project's, or the company's prefix. */
function known(ctx, id) {
  const p = parseId(id || "");
  if (!p) return false;
  if (ctx.coreRules.has(id) || projectRules(ctx).has(id)) return true;
  return p.prefix === companyPrefix(ctx);
}

const REP01 = {
  id: "REP-01",
  scope: "repository",
  criterion: "AE23",
  severityFrom: "finding",
  run(ctx) {
    const r = ctx.repo;
    if (!r) return [];
    const b = r.block;
    const out = [];
    if (b.end === null) out.push(finding("REP-01", A, b.begin, "the team-os block has no end marker", "TO-DCL-1"));
    if (b.fenced) out.push(finding("REP-01", A, b.begin, "the team-os block is inside a code fence, so agents read it as an example", "TO-DCL-1"));
    for (const line of b.extraBegins) out.push(finding("REP-01", A, line, "a second team-os block; keep one", "TO-DCL-1"));
    const labels = new Set(b.lines.map((l) => l.label));
    for (const [label, spec] of Object.entries(BLOCK_LINES)) {
      if (!spec.required || labels.has(label)) continue;
      if (spec.code && !r.hasCode) continue;
      out.push(finding("REP-01", A, b.begin, `the team-os block lacks the line "${label}" (${spec.rule})`, spec.rule));
    }
    return out;
  },
};

const REP02 = {
  id: "REP-02",
  scope: "repository",
  criterion: "AE23",
  severityFrom: "finding",
  run(ctx) {
    const r = ctx.repo;
    if (!r) return [];
    const out = [];
    const ruleAt = (line) => {
      const f = [...r.block.lines].reverse().find((l) => l.line <= line);
      return (f && BLOCK_LINES[f.label] && BLOCK_LINES[f.label].rule) || "TO-DCL-1";
    };
    for (const line of r.block.placeholders) out.push(finding("REP-02", A, line, "a {{placeholder}} from the template is still in the team-os block", ruleAt(line)));
    for (const l of r.block.lines) {
      if (!l.value) out.push(finding("REP-02", A, l.line, `the line "${l.label}" of the team-os block is empty`, (BLOCK_LINES[l.label] || { rule: "TO-DCL-1" }).rule));
    }
    return out;
  },
};

const REP03 = {
  id: "REP-03",
  scope: "repository",
  criterion: "AE24",
  severityFrom: "contract",
  run(ctx) {
    if (!ctx.repo || !ctx.exists("CLAUDE.md")) return [];
    const first = ctx.text("CLAUDE.md").split("\n")[0].trim();
    return first === "@AGENTS.md" ? [] : [finding("REP-03", "CLAUDE.md", 1, `CLAUDE.md starts with "${first.slice(0, 40)}"; its first line must be @AGENTS.md, so Claude Code reads the shared instructions`)];
  },
};

const REP04 = {
  id: "REP-04",
  scope: "repository",
  criterion: "AE25",
  severityFrom: "TO-DCL-2",
  run(ctx) {
    const r = ctx.repo;
    if (!r) return [];
    if (r.settings.missing) return [finding("REP-04", S, 1, `there is no ${S}`, "TO-DCL-2")];
    if (r.settings.error) return [finding("REP-04", S, 1, `${S} cannot be read: ${r.settings.error}`, "TO-DCL-2")];
    const lang = r.settings.value.language;
    return typeof lang === "string" && lang.trim() ? [] : [finding("REP-04", S, 1, `${S} sets no "language" (TO-DCL-2)`, "TO-DCL-2")];
  },
};

const REP05 = {
  id: "REP-05",
  scope: "repository",
  criterion: "AE25",
  severityFrom: "TO-SEC-2",
  run(ctx) {
    const r = ctx.repo;
    if (!r || !r.adoptionDeny || r.settings.error) return [];
    const have = new Set(r.settings.missing ? [] : ((r.settings.value.permissions && r.settings.value.permissions.deny) || []).map(normDeny));
    return r.adoptionDeny.filter((d) => !have.has(normDeny(d))).map((d) => finding("REP-05", S, 1, `${S} does not deny ${d} (TO-SEC-2)`, "TO-SEC-2"));
  },
};

const REP06 = {
  id: "REP-06",
  scope: "repository",
  criterion: "AE26",
  severityFrom: "TO-DCL-10",
  run(ctx) {
    if (!ctx.repo || ctx.exists("REVIEW.md")) return [];
    return [finding("REP-06", A, ctx.repo.block.begin, "there is no REVIEW.md at the root (TO-DCL-10)", "TO-DCL-10")];
  },
};

const REP07 = {
  id: "REP-07",
  scope: "repository",
  criterion: "AE26",
  severityFrom: "TO-SEC-1",
  run(ctx) {
    if (!ctx.repo) return [];
    return ["CLAUDE.local.md", ".claude/settings.local.json"]
      .filter((p) => !ctx.repo.isIgnored(p))
      .map((p) => finding("REP-07", ".gitignore", 1, `${p} is not ignored; it is personal and may hold credentials`, "TO-SEC-1"));
  },
};

const REP08 = {
  id: "REP-08",
  scope: "repository",
  criterion: "AE27",
  severityFrom: "warning",
  run(ctx) {
    const a = ctx.repo && ctx.repo.adoption;
    if (!a || !a.managed || typeof a.managed !== "object") return [];
    const out = [];
    for (const [file, hash] of Object.entries(a.managed)) {
      if (file === "CLAUDE.md") continue;
      if (!ctx.exists(file)) {
        out.push(finding("REP-08", J, 1, `the managed file ${file} is gone`));
        continue;
      }
      const now = crypto.createHash("sha256").update(normalize(ctx.text(file)), "utf8").digest("hex");
      if (now !== hash) out.push(finding("REP-08", file, 1, `${file} changed since adoption; run adopt-repo again to record it, or restore it`));
    }
    return out;
  },
};

const REP09 = {
  id: "REP-09",
  scope: "repository",
  criterion: "AE25",
  severityFrom: "contract",
  run(ctx) {
    const r = ctx.repo;
    if (!r) return [];
    if (r.adoptionError) return [finding("REP-09", J, 1, r.adoptionError)];
    if (!r.adoptionDeny) return [finding("REP-09", J, 1, `${J} has no company.deny list, so the deny rules cannot be checked`)];
    const shared = r.adoptionShared;
    if (shared !== undefined && !(Array.isArray(shared) && shared.every((s) => typeof s === "string" && s.trim() !== ""))) {
      return [finding("REP-09", J, 1, `${J}: company.sharedBranches must be a list of branch names and * patterns`)];
    }
    const production = r.adoptionProduction;
    if (production !== undefined) {
      if (!Array.isArray(production)) return [finding("REP-09", J, 1, `${J}: company.production must be a list of patterns with their examples`)];
      const problems = production.flatMap((e) => entryProblems(e));
      if (problems.length) return [finding("REP-09", J, 1, `${J}: company.production: ${problems.join("; ")}`)];
    }
    return [];
  },
};

// An adoption written before the hooks knew shared branches: the guard of TO-GIT-4 then knows none.
const REP10 = {
  id: "REP-10",
  scope: "repository",
  criterion: "AE25",
  severityFrom: "warning",
  run(ctx) {
    const r = ctx.repo;
    if (!r || r.adoptionError) return [];
    const missing = [];
    if (r.adoptionShared === undefined) missing.push("company.sharedBranches, so no branch is guarded as shared (TO-GIT-4)");
    if (r.adoptionProduction === undefined) missing.push("company.production, so no production command is guarded (TO-WRK-6)");
    if (!missing.length) return [];
    return [finding("REP-10", J, 1, `${J} has no ${missing.join(", and no ")}; run adopt-repo again to copy them from the instance`)];
  },
};

// ---- Exceptions ----

function allMarkers(ctx) {
  if (ctx._markers) return ctx._markers;
  const out = [];
  for (const file of ctx.repo.markerFiles) for (const m of markers(ctx.text(file))) out.push({ ...m, file });
  return (ctx._markers = out);
}

const EXC01 = {
  id: "EXC-01",
  scope: "repository",
  criterion: "AE28",
  severityFrom: "contract",
  run(ctx) {
    if (!ctx.repo) return [];
    const out = [];
    for (const m of allMarkers(ctx)) {
      const missing = [!m.reason && "reason", !m.decision && "decision", !m.until && "until"].filter(Boolean);
      if (missing.length) out.push(finding("EXC-01", m.file, m.line, `the exception marker lacks ${missing.join(", ")}`));
    }
    return out;
  },
};

const EXC02 = {
  id: "EXC-02",
  scope: "repository",
  criterion: "AE28",
  severityFrom: "contract",
  run(ctx) {
    if (!ctx.repo) return [];
    return allMarkers(ctx)
      .filter((m) => !known(ctx, m.id))
      .map((m) => finding("EXC-02", m.file, m.line, `the exception marker names "${m.id}", which is no rule the repository knows`));
  },
};

const EXC03 = {
  id: "EXC-03",
  scope: "repository",
  criterion: "AE28",
  severityFrom: "contract",
  run(ctx) {
    if (!ctx.repo) return [];
    const rules = projectRules(ctx);
    const out = [];
    for (const m of allMarkers(ctx)) {
      const r = rules.get(m.id);
      if (!r) continue;
      const f = r.block.fields.get("Exceptions");
      if (!exceptionFiles(f ? f.value : "").includes(m.file)) out.push(finding("EXC-03", m.file, m.line, `${m.id} does not list ${m.file} under Exceptions`, m.id));
    }
    return out;
  },
};

const EXC04 = {
  id: "EXC-04",
  scope: "repository",
  criterion: "AE28",
  severityFrom: "contract",
  run(ctx) {
    if (!ctx.repo) return [];
    const out = [];
    const marks = allMarkers(ctx);
    for (const [id, r] of projectRules(ctx)) {
      const f = r.block.fields.get("Exceptions");
      if (!f) continue;
      for (const file of exceptionFiles(f.value)) {
        if (!marks.some((m) => m.id === id && m.file === file)) out.push(finding("EXC-04", r.file, f.line, `${id} lists an exception in ${file}, which has no marker for it`, id));
      }
    }
    return out;
  },
};

const EXC05 = {
  id: "EXC-05",
  scope: "repository",
  criterion: "AE28",
  severityFrom: "contract",
  run(ctx) {
    if (!ctx.repo) return [];
    const out = [];
    for (const m of allMarkers(ctx)) {
      if (!m.until || m.until === "never") continue;
      if (!isDate(m.until)) out.push(finding("EXC-05", m.file, m.line, `the exception's until "${m.until}" is not a date or never`));
      else if (m.until < ctx.today) out.push(finding("EXC-05", m.file, m.line, `the exception expired on ${m.until}`));
    }
    return out;
  },
};

// ---- Debt ----

const debtFiles = (ctx) => ctx.files.filter((f) => /^\.team-os\/debt\/[^/]+\.txt$/.test(f));
const idOf = (file) => file.replace(/^\.team-os\/debt\//, "").replace(/\.txt$/, "");

const DEBT01 = {
  id: "DEBT-01",
  scope: "repository",
  criterion: "AE29",
  severityFrom: "contract",
  needsBase: true,
  run(ctx) {
    if (!ctx.repo || !ctx.base) return [];
    const out = [];
    for (const file of debtFiles(ctx)) {
      const before = ctx.base.show(file);
      if (before === null) continue;
      const n0 = debtEntries(before).length;
      const n1 = debtEntries(ctx.text(file)).length;
      if (n1 > n0) out.push(finding("DEBT-01", file, 1, `the debt grew from ${n0} to ${n1} entries; debt only shrinks, and re-freezing needs the owner`));
    }
    return out;
  },
};

const DEBT02 = {
  id: "DEBT-02",
  scope: "repository",
  criterion: "AE29",
  severityFrom: "contract",
  run(ctx) {
    if (!ctx.repo) return [];
    const out = [];
    for (const file of debtFiles(ctx)) {
      for (const e of debtEntries(ctx.text(file))) {
        if (!e.until || e.until === "never") continue;
        if (!isDate(e.until)) out.push(finding("DEBT-02", file, e.line, `the entry's until "${e.until}" is not a date or never`));
        else if (e.until < ctx.today) out.push(finding("DEBT-02", file, e.line, `the entry expired on ${e.until}; fix it or ask the owner to re-freeze it`));
      }
    }
    return out;
  },
};

const DEBT03 = {
  id: "DEBT-03",
  scope: "repository",
  criterion: "AE29",
  severityFrom: "contract",
  run(ctx) {
    if (!ctx.repo) return [];
    const out = [];
    const rules = projectRules(ctx);
    const files = debtFiles(ctx);
    for (const file of files) {
      if (!known(ctx, idOf(file))) out.push(finding("DEBT-03", file, 1, `the debt file names ${idOf(file)}, which is no rule the repository knows`));
    }
    for (const [id, r] of rules) {
      const f = r.block.fields.get("Debt");
      const count = debtCount(f ? f.value : null);
      if (count === null) continue;
      const file = `.team-os/debt/${id}.txt`;
      const entries = files.includes(file) ? debtEntries(ctx.text(file)).length : 0;
      if (entries !== count) out.push(finding("DEBT-03", r.file, f.line, `${id} says ${count} in its Debt field, and ${file} holds ${entries}`, id));
    }
    return out;
  },
};

export const checks = [REP01, REP02, REP03, REP04, REP05, REP06, REP07, REP08, REP09, REP10, EXC01, EXC02, EXC03, EXC04, EXC05, DEBT01, DEBT02, DEBT03];
