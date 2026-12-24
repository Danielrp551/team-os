// The rule part of the team-os reader: area headers, rule blocks, tombstones and the index.
// Pure functions: text in, data out. It imports only its sibling, so a Claude Code mod
// can use it as well as the validator (ADR 0028). The format is standard/rule-format.md.

import { toLines, fenceFlags } from "./markdown.mjs";
import { looksLikeDeclarations } from "./declarations.mjs";

export const LEVELS = ["core", "company", "project"];

export const BCP14 =
  "The key words MUST, MUST NOT, SHOULD, SHOULD NOT and MAY in this document are to be " +
  "interpreted as described in BCP 14 (RFC 2119, RFC 8174) when, and only when, they appear " +
  "in all capitals.";

export const REQUIRED_FIELDS = [
  "Rule",
  "Why",
  "Strength",
  "Enforced by",
  "Applies to",
  "Debt",
  "Exceptions",
  "History",
];

export const ID_PATTERN = /^([A-Z][A-Z0-9]*)-([A-Z]+)-([1-9][0-9]*)$/;
const ID_IN_TEXT = /\b([A-Z][A-Z0-9]*-[A-Z]+-[1-9][0-9]*)\b/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const collapse = (s) => s.replace(/\s+/g, " ").trim();

/** Whether a YYYY-MM-DD string is a real calendar date. */
export function isDate(s) {
  if (!DATE.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

/** Parses an id into its parts, or returns null. */
export function parseId(id) {
  const m = id.match(ID_PATTERN);
  return m ? { prefix: m[1], area: m[2], n: Number(m[3]) } : null;
}

/** Orders ids by prefix, area, then number as a number. */
export function compareIds(a, b) {
  const pa = parseId(a);
  const pb = parseId(b);
  if (!pa || !pb) return a < b ? -1 : a > b ? 1 : 0;
  if (pa.prefix !== pb.prefix) return pa.prefix < pb.prefix ? -1 : 1;
  if (pa.area !== pb.area) return pa.area < pb.area ? -1 : 1;
  return pa.n - pb.n;
}

/** Reads the `Enforced by` value: { kind, name } with kind guard, hook, to build, review or null. */
export function parseEnforcer(value) {
  const first = (value.split("\n")[0] || "").trim();
  const rest = value.split("\n").slice(1).join("\n").trim();
  let m = first.match(/^(guard|hook):(.*)$/);
  if (m) return { kind: m[1], name: (m[2].trim() || rest) };
  m = first.match(/^to build:(.*)$/);
  if (m) return { kind: "to build", name: (m[1].trim() || rest) };
  if (/^review\b/.test(first)) return { kind: "review", name: "" };
  return { kind: null, name: "" };
}

/** Reads the Strength line: { strength, state, since } (since is null when absent). */
export function parseStrength(value) {
  const first = (value.split("\n")[0] || "").trim();
  const m = first.match(/^(MUST|SHOULD)\s*·\s*\*\*State:\*\*\s*(warn|block)\s*(?:\(since\s+([^)]*)\))?\s*$/);
  if (!m) return { strength: null, state: null, since: null };
  return { strength: m[1], state: m[2], since: m[3] === undefined ? null : m[3].trim() };
}

/**
 * Parses one area file.
 * Returns:
 * {
 *   isArea, header: { level, prefix, owner, line } | null, hasSentence,
 *   blocks: [{ heading, idText, title, line, endLine, fields, text, tombstone }]
 * }
 * Each field is { value, line }. `text` is the block's lines joined, for word checks.
 */
export function parseArea(text) {
  const lines = toLines(text);
  const fenced = fenceFlags(lines);

  let header = null;
  for (let i = 0; i < lines.length; i++) {
    if (fenced[i]) continue;
    // groups that cannot cross a `·`, so a long line is read in linear time
    const m = lines[i].match(/^Level:([^·]*)·[ \t]*Prefix:([^·]*)·[ \t]*Owner:(.*)$/);
    if (m) {
      header = { level: m[1].trim(), prefix: m[2].trim(), owner: m[3].trim(), line: i + 1 };
      break;
    }
    if (/^Level:/.test(lines[i])) {
      header = { level: null, prefix: null, owner: null, line: i + 1, malformed: true };
      break;
    }
  }

  const prose = lines.filter((_, i) => !fenced[i]).join("\n");
  const hasSentence = collapse(prose).includes(BCP14);

  const blocks = [];
  let current = null;
  const close = (end) => {
    if (!current) return;
    current.endLine = end;
    current.text = lines.slice(current.line - 1, end).join("\n");
    blocks.push(current);
    current = null;
  };

  for (let i = 0; i < lines.length; i++) {
    if (fenced[i]) {
      if (current) current.body.push({ text: lines[i], line: i + 1, fenced: true });
      continue;
    }
    const h = lines[i].match(/^(#{1,6})\s+(.*?)\s*$/);
    if (h && h[1].length <= 3) {
      close(i);
      if (h[1].length === 3 && h[2].includes(" · ")) {
        const at = h[2].indexOf(" · ");
        current = {
          heading: h[2],
          idText: h[2].slice(0, at).trim(),
          title: h[2].slice(at + 3).trim(),
          line: i + 1,
          body: [],
        };
      }
      continue;
    }
    if (current) current.body.push({ text: lines[i], line: i + 1, fenced: false });
  }
  close(lines.length);

  for (const b of blocks) {
    b.fields = new Map();
    let field = null;
    for (const row of b.body) {
      const m = !row.fenced && row.text.match(/^- \*\*([^*:]+):\*\*\s?(.*)$/);
      if (m) {
        field = { name: m[1].trim(), value: m[2], line: row.line, rows: [] };
        if (!b.fields.has(field.name)) b.fields.set(field.name, field);
      } else if (field) {
        field.rows.push(row.text);
      }
    }
    for (const f of b.fields.values()) {
      const tail = f.rows.join("\n").replace(/\s+$/, "");
      f.value = (f.value.trim() + (tail.trim() ? "\n" + tail : "")).trim();
      delete f.rows;
    }
    b.tombstone = b.title === "Retired";
    delete b.body;
  }

  const isDeclarations = blocks.length === 0 && looksLikeDeclarations(text);
  const isArea = !isDeclarations && (header !== null || blocks.length > 0);
  return { isArea, isDeclarations, header, hasSentence, blocks };
}

/** The rule object the checks, the index and the mod use. */
export function toRule(block, file) {
  const id = parseId(block.idText);
  const field = (name) => block.fields.get(name);
  const strength = field("Strength") ? parseStrength(field("Strength").value) : { strength: null, state: null, since: null };
  const enforcer = field("Enforced by") ? parseEnforcer(field("Enforced by").value) : { kind: null, name: "" };
  const varies = field("Varies");
  const variesId = varies ? (varies.value.match(ID_IN_TEXT) || [])[1] || null : null;
  const retired = field("Retired");
  return {
    id: block.idText,
    valid: Boolean(id),
    prefix: id ? id.prefix : null,
    area: id ? id.area : null,
    title: block.title,
    file,
    line: block.line,
    tombstone: block.tombstone,
    retired: retired ? (retired.value.match(/^(\d{4}-\d{2}-\d{2})/) || [])[1] || null : null,
    strength: strength.strength,
    state: strength.state,
    since: strength.since,
    enforcedBy: enforcer.kind,
    enforcerName: enforcer.name,
    appliesTo: field("Applies to") ? field("Applies to").value.split("\n")[0].trim() : null,
    varies: variesId,
  };
}

/** Builds the index of one standard folder from its parsed areas: [{ file, area }]. */
export function buildIndex(areas) {
  const withHeader = areas.find((a) => a.area.header && a.area.header.level);
  const level = withHeader ? withHeader.area.header.level : null;
  const prefix = withHeader ? withHeader.area.header.prefix : null;
  const rules = [];
  const retired = [];
  for (const { file, area } of areas) {
    for (const block of area.blocks) {
      const r = toRule(block, file);
      if (!r.valid) continue;
      if (r.tombstone) {
        retired.push({ id: r.id, title: r.title, file: r.file, retired: r.retired });
      } else {
        rules.push({
          id: r.id,
          title: r.title,
          file: r.file,
          area: r.area,
          strength: r.strength,
          state: r.state,
          since: r.since,
          enforcedBy: r.enforcedBy,
          appliesTo: r.appliesTo,
        });
      }
    }
  }
  rules.sort((a, b) => compareIds(a.id, b.id) || (a.file < b.file ? -1 : 1));
  retired.sort((a, b) => compareIds(a.id, b.id) || (a.file < b.file ? -1 : 1));
  return { schema: 1, level, prefix, rules, retired };
}

/** Serializes an index the one way the validator writes it. */
export function serializeIndex(index) {
  return JSON.stringify(index, null, 2) + "\n";
}

export const HISTORY_VERBS = ["Added", "Edited", "Tightened", "Amended", "Promoted", "Re-frozen", "Retired", "Redacted"];
const ENTRY_START = new RegExp(`(^|[.;]\\s+|\\n\\s*(?:-\\s+)?)(${HISTORY_VERBS.join("|")})\\s+(\\d{4}-\\d{2}-\\d{2})`, "g");

/**
 * Splits a History value into entries: { verb, date, text }.
 * An entry starts at a verb and a date, at the start of the value or after ". ", "; " or a
 * line break, outside quoted text. `text` has its whitespace collapsed.
 */
export function historyEntries(value) {
  const blanked = value
    .replace(/"[^"]*"/g, (s) => s.replace(/[^\n]/g, " "))
    .replace(/«[^»]*»/g, (s) => s.replace(/[^\n]/g, " "));
  const starts = [];
  for (const m of blanked.matchAll(ENTRY_START)) starts.push({ at: m.index + m[1].length, verb: m[2], date: m[3] });
  return starts.map((s, i) => ({
    verb: s.verb,
    date: s.date,
    text: value.slice(s.at, i + 1 < starts.length ? starts[i + 1].at : value.length).replace(/\s+/g, " ").trim(),
  }));
}

/** Whether an entry or a Retired line names who approved it. */
export function hasApprover(text) {
  return /approved by\s+(?![<{])[^\s.,;)]*\p{L}/iu.test(text);
}

/**
 * A block's text for comparison: trailing whitespace removed, trailing blank lines dropped,
 * and the Exceptions and Debt fields left out, since they change through their own records.
 */
export function comparableText(block) {
  const out = [];
  let skipping = false;
  for (const raw of block.text.split("\n")) {
    const line = raw.replace(/\s+$/, "");
    const field = line.match(/^- \*\*([^*:]+):\*\*/);
    if (field) skipping = field[1].trim() === "Exceptions" || field[1].trim() === "Debt";
    else if (/^#{1,6}\s/.test(line)) skipping = false;
    if (!skipping) out.push(line);
  }
  while (out.length && out[out.length - 1] === "") out.pop();
  return out.join("\n");
}

/** The count in a Debt field: 0 for "none", a number for "<count> on YYYY-MM-DD", or null. */
export function debtCount(value) {
  if (!value) return null;
  if (/^none\b/i.test(value.trim())) return 0;
  const m = value.trim().match(/^(\d+)\b/);
  return m ? Number(m[1]) : null;
}
