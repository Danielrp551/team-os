// The STD checks: the format of the standard, at any level, and the links of its documents.
// Each check is { id, scope, criterion, severityFrom, run(context) } and returns findings
// { check, file, line, message, rule }. The runner adds the severity.
// Check ids and what triggers them: docs/initiatives/validator/phases/F1-standard/PLAN.md.

import path from "node:path";
import { LEVELS, REQUIRED_FIELDS, parseId, isDate, toRule } from "../../lib/rules.mjs";
import { anchors, links } from "../../lib/markdown.mjs";

const finding = (check, file, line, message, rule = null) => ({ check, file, line, message, rule });

/** Every parsed block of every area, with its standard and file. */
function* eachBlock(ctx) {
  for (const std of ctx.standards) {
    for (const { file, area } of std.areas) {
      for (const block of area.blocks) yield { std, file, area, block, rule: toRule(block, file) };
    }
  }
}

const STD00 = {
  id: "STD-00",
  scope: "standard",
  criterion: "AE4",
  severityFrom: "contract",
  run(ctx) {
    return ctx.standards
      .filter((s) => s.areas.length === 0 && s.declarations.length === 0)
      .map((s) => finding("STD-00", s.dir, 1, `the standard folder ${s.dir} holds no area file, so nothing was checked`));
  },
};

const STD01 = {
  id: "STD-01",
  scope: "standard",
  criterion: "AE7",
  severityFrom: "contract",
  run(ctx) {
    const out = [];
    for (const std of ctx.standards) {
      for (const { file, area } of std.areas) {
        const h = area.header;
        if (!h) out.push(finding("STD-01", file, 1, "the area file has no `Level: … · Prefix: … · Owner: …` line"));
        else if (h.malformed) out.push(finding("STD-01", file, h.line, "the `Level:` line does not read `Level: <level> · Prefix: <prefix> · Owner: <owner>`"));
        else if (!LEVELS.includes(h.level)) out.push(finding("STD-01", file, h.line, `the level "${h.level}" is not core, company or project`));
        if (!area.hasSentence) out.push(finding("STD-01", file, h ? h.line : 1, "the area file lacks the BCP 14 sentence of rule-format.md"));
      }
    }
    return out;
  },
};

const STD02 = {
  id: "STD-02",
  scope: "standard",
  criterion: "AE8",
  severityFrom: "contract",
  run(ctx) {
    const out = [];
    for (const { file, block, rule } of eachBlock(ctx)) {
      if (block.tombstone) continue;
      for (const name of REQUIRED_FIELDS) {
        const f = block.fields.get(name);
        if (!f) out.push(finding("STD-02", file, block.line, `${block.idText} lacks the field "${name}"`, block.idText));
        else if (!f.value) out.push(finding("STD-02", file, f.line, `${block.idText} has the field "${name}" empty`, block.idText));
      }
      const s = block.fields.get("Strength");
      if (s && s.value && rule.strength === null) {
        out.push(finding("STD-02", file, s.line, `${block.idText}: the Strength line does not read "MUST|SHOULD · **State:** warn|block (since YYYY-MM-DD)"`, block.idText));
      }
    }
    return out;
  },
};

const STD03 = {
  id: "STD-03",
  scope: "standard",
  criterion: "AE8",
  severityFrom: "contract",
  run(ctx) {
    const out = [];
    for (const { file, area, block } of eachBlock(ctx)) {
      const id = parseId(block.idText);
      if (!id) {
        out.push(finding("STD-03", file, block.line, `"${block.idText}" is not an id of the form PREFIX-AREA-n`, block.idText));
      } else if (area.header && area.header.prefix && id.prefix !== area.header.prefix) {
        out.push(finding("STD-03", file, block.line, `${block.idText} has the prefix ${id.prefix}, but the file declares ${area.header.prefix}`, block.idText));
      }
    }
    return out;
  },
};

const STD04 = {
  id: "STD-04",
  scope: "standard",
  criterion: "AE8",
  severityFrom: "contract",
  run(ctx) {
    const out = [];
    for (const std of ctx.standards) {
      const seen = new Map();
      for (const { file, area } of std.areas) {
        for (const block of area.blocks) {
          const first = seen.get(block.idText);
          if (first) out.push(finding("STD-04", file, block.line, `${block.idText} is already used at ${first}`, block.idText));
          else seen.set(block.idText, `${file}:${block.line}`);
        }
      }
    }
    return out;
  },
};

/** Blanks bold, inline code, quotes and link targets, keeping newlines and positions. */
function stripForWords(text) {
  const blank = (s) => s.replace(/[^\n]/g, " ");
  return text
    .replace(/\*\*[^*]+\*\*/g, blank)
    .replace(/`[^`]*`/g, blank)
    .replace(/"[^"]*"/g, blank)
    .replace(/«[^»]*»/g, blank)
    .replace(/\]\([^)]*\)/g, blank);
}

const STD05 = {
  id: "STD-05",
  scope: "standard",
  criterion: "AE8",
  severityFrom: "contract",
  run(ctx) {
    const out = [];
    for (const { file, block } of eachBlock(ctx)) {
      const plain = stripForWords(block.text);
      const m = plain.match(/\b(must|should|shall)\b/);
      if (m) {
        const line = block.line + plain.slice(0, m.index).split("\n").length - 1;
        out.push(finding("STD-05", file, line, `${block.idText} uses "${m[1]}" in lowercase; normative words go in capitals`, block.idText));
      }
    }
    return out;
  },
};

const STD06 = {
  id: "STD-06",
  scope: "standard",
  criterion: "AE8",
  severityFrom: "contract",
  run(ctx) {
    const out = [];
    for (const { file, block, rule } of eachBlock(ctx)) {
      if (rule.strength === "SHOULD" && rule.state === "block") {
        out.push(finding("STD-06", file, block.fields.get("Strength").line, `${rule.id} is a SHOULD in block; a SHOULD never blocks`, rule.id));
      }
    }
    return out;
  },
};

const STD07 = {
  id: "STD-07",
  scope: "standard",
  criterion: "AE8",
  severityFrom: "contract",
  run(ctx) {
    const out = [];
    for (const { file, block, rule } of eachBlock(ctx)) {
      if (!rule.state) continue;
      const line = block.fields.get("Strength").line;
      if (rule.since === null) {
        if (rule.state === "block") out.push(finding("STD-07", file, line, `${rule.id} is in block with no "(since YYYY-MM-DD)"`, rule.id));
      } else if (!isDate(rule.since)) {
        out.push(finding("STD-07", file, line, `${rule.id} has the date "${rule.since}", which is not YYYY-MM-DD`, rule.id));
      } else if (rule.since > ctx.today) {
        out.push(finding("STD-07", file, line, `${rule.id} has the date ${rule.since}, later than today (${ctx.today})`, rule.id));
      }
    }
    return out;
  },
};

const STD08 = {
  id: "STD-08",
  scope: "standard",
  criterion: "AE8",
  severityFrom: "contract",
  run(ctx) {
    const out = [];
    for (const { file, block, rule } of eachBlock(ctx)) {
      const f = block.fields.get("Enforced by");
      if (!f || !f.value) continue;
      if (rule.enforcedBy === null) {
        out.push(finding("STD-08", file, f.line, `${block.idText}: "Enforced by" is not guard: <name>, hook: <name>, to build: <what> or review`, block.idText));
      } else if (rule.enforcedBy !== "review" && !rule.enforcerName) {
        out.push(finding("STD-08", file, f.line, `${block.idText}: "Enforced by: ${rule.enforcedBy}:" names nothing`, block.idText));
      }
    }
    return out;
  },
};

const STD09 = {
  id: "STD-09",
  scope: "standard",
  criterion: "AE8",
  severityFrom: "contract",
  run(ctx) {
    const out = [];
    for (const { file, block, rule } of eachBlock(ctx)) {
      if (rule.state === "block" && (rule.enforcedBy === "to build" || rule.enforcedBy === "review")) {
        out.push(finding("STD-09", file, block.fields.get("Enforced by").line, `${rule.id} is in block, but is enforced by ${rule.enforcedBy}; a block rule needs a guard or a hook`, rule.id));
      }
    }
    return out;
  },
};

const STD10 = {
  id: "STD-10",
  scope: "standard",
  criterion: "AE8",
  severityFrom: "contract",
  run(ctx) {
    const out = [];
    for (const { file, block, rule } of eachBlock(ctx)) {
      if (!block.tombstone) continue;
      if (!rule.retired || !isDate(rule.retired)) {
        out.push(finding("STD-10", file, block.line, `${block.idText} is retired, but has no "- **Retired:** YYYY-MM-DD" line`, block.idText));
      }
    }
    return out;
  },
};

const STD11 = {
  id: "STD-11",
  scope: "standard",
  criterion: "AE9",
  severityFrom: "contract",
  run(ctx) {
    const out = [];
    const levelOfPrefix = new Map([["TO", "core"]]);
    for (const std of ctx.standards) if (std.prefix && std.level) levelOfPrefix.set(std.prefix, std.level);
    for (const { file, area, block, rule } of eachBlock(ctx)) {
      const f = block.fields.get("Varies");
      if (!f) continue;
      const level = area.header && area.header.level;
      const rank = LEVELS.indexOf(level);
      if (level === "core") {
        out.push(finding("STD-11", file, f.line, `${block.idText} is a core rule and varies another one; the core has no higher level`, block.idText));
        continue;
      }
      if (!rule.varies) {
        out.push(finding("STD-11", file, f.line, `${block.idText}: "Varies" names no rule id`, block.idText));
        continue;
      }
      const target = parseId(rule.varies);
      const targetLevel = levelOfPrefix.get(target.prefix);
      if (target.prefix === (area.header && area.header.prefix) || (targetLevel && LEVELS.indexOf(targetLevel) >= rank)) {
        out.push(finding("STD-11", file, f.line, `${block.idText} varies ${rule.varies}, which is not of a higher level`, block.idText));
      } else if (target.prefix === "TO" && !ctx.coreRules.has(rule.varies)) {
        out.push(finding("STD-11", file, f.line, `${block.idText} varies ${rule.varies}, which does not exist in the core`, block.idText));
      } else if (!targetLevel && level === "company") {
        out.push(finding("STD-11", file, f.line, `${block.idText} varies ${rule.varies}; a company rule can only vary a core rule`, block.idText));
      }
    }
    return out;
  },
};

const STD12 = {
  id: "STD-12",
  scope: "standard",
  criterion: "AE10",
  severityFrom: "TO-DCL-1",
  run(ctx) {
    const out = [];
    const levelsOf = new Map();
    const company = ctx.repo && ctx.repo.adoption && ctx.repo.adoption.company && ctx.repo.adoption.company.prefix;
    if (typeof company === "string" && company) levelsOf.set(company, new Set(["company"]));
    for (const std of ctx.standards) {
      for (const { area } of std.areas) {
        const h = area.header;
        if (!h || !h.prefix || !LEVELS.includes(h.level)) continue;
        if (!levelsOf.has(h.prefix)) levelsOf.set(h.prefix, new Set());
        levelsOf.get(h.prefix).add(h.level);
      }
    }
    for (const std of ctx.standards) {
      for (const { file, area } of std.areas) {
        const h = area.header;
        if (!h || !h.prefix || !LEVELS.includes(h.level) || h.level === "core") continue;
        if (h.prefix === "TO") out.push(finding("STD-12", file, h.line, `the ${h.level} level uses the prefix TO, which belongs to the core (TO-DCL-1)`, "TO-DCL-1"));
        else if (levelsOf.get(h.prefix).size > 1) out.push(finding("STD-12", file, h.line, `the prefix ${h.prefix} is used by more than one level (TO-DCL-1)`, "TO-DCL-1"));
      }
    }
    return out;
  },
};

const STD13 = {
  id: "STD-13",
  scope: "standard",
  criterion: "AE12",
  severityFrom: "contract",
  run(ctx) {
    const out = [];
    for (const std of ctx.standards) {
      if (std.areas.length === 0) continue;
      const file = `${std.dir}/index.json`;
      if (!ctx.exists(file)) {
        out.push(finding("STD-13", file, 1, "index.json is missing; run the validator with --write-index"));
        continue;
      }
      let current;
      try {
        current = JSON.parse(ctx.text(file));
      } catch (e) {
        out.push(finding("STD-13", file, 1, `index.json cannot be read: ${e.message}`));
        continue;
      }
      if (canonical(current) !== canonical(std.index)) {
        out.push(finding("STD-13", file, 1, "index.json does not match the rule blocks; run the validator with --write-index"));
      }
    }
    return out;
  },
};

/** A stable string for deep comparison: keys sorted at every level. */
function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

/** Turns a link target into { path, anchor } relative to the root, or null when it is not checked. */
export function resolveLink(fromFile, target, remote) {
  let t = target;
  const gh = t.match(/^https?:\/\/github\.com\/([^/]+\/[^/#?]+)\/(?:blob|tree)\/[^/]+\/([^?#]*)(\?[^#]*)?(#.*)?$/i);
  if (gh) {
    if (!remote || gh[1].toLowerCase() !== remote.toLowerCase()) return null;
    t = "/" + gh[2] + (gh[4] || "");
  } else if (/^[a-z][a-z0-9+.-]*:/i.test(t) || t.startsWith("//")) {
    return null;
  }
  const hash = t.indexOf("#");
  let file = hash >= 0 ? t.slice(0, hash) : t;
  const anchor = hash >= 0 ? t.slice(hash + 1) : null;
  file = file.replace(/\?.*$/, "");
  try {
    file = decodeURIComponent(file);
  } catch {
    /* keep it as written */
  }
  let resolved;
  if (file === "") resolved = fromFile;
  else if (file.startsWith("/")) resolved = path.posix.normalize(file.slice(1));
  else resolved = path.posix.normalize(path.posix.join(path.posix.dirname(fromFile), file));
  resolved = resolved.replace(/\/$/, "");
  if (resolved === "" || resolved === ".") resolved = ".";
  if (resolved.startsWith("..")) return { path: resolved, anchor, outside: true };
  return { path: resolved, anchor, outside: false };
}

const STD14 = {
  id: "STD-14",
  scope: "links",
  criterion: "AE13",
  severityFrom: "contract",
  run(ctx) {
    const out = [];
    for (const file of ctx.linkFiles) {
      for (const link of links(ctx.text(file))) {
        const r = resolveLink(file, link.target, ctx.remote);
        if (!r) continue;
        if (r.outside || (r.path !== "." && !ctx.exists(r.path))) {
          out.push(finding("STD-14", file, link.line, `the link "${link.target}" points to ${r.path}, which does not exist`));
        }
      }
    }
    return out;
  },
};

const STD15 = {
  id: "STD-15",
  scope: "links",
  criterion: "AE13",
  severityFrom: "contract",
  run(ctx) {
    const out = [];
    const cache = new Map();
    for (const file of ctx.linkFiles) {
      for (const link of links(ctx.text(file))) {
        const r = resolveLink(file, link.target, ctx.remote);
        if (!r || r.outside || !r.anchor || !r.path.toLowerCase().endsWith(".md") || !ctx.exists(r.path)) continue;
        if (!cache.has(r.path)) cache.set(r.path, anchors(ctx.text(r.path)));
        if (!cache.get(r.path).has(r.anchor)) {
          out.push(finding("STD-15", file, link.line, `the link "${link.target}" names the anchor #${r.anchor}, which ${r.path} does not have`));
        }
      }
    }
    return out;
  },
};

export const checks = [STD00, STD01, STD02, STD03, STD04, STD05, STD06, STD07, STD08, STD09, STD10, STD11, STD12, STD13, STD14, STD15];
