// The adopted-repository part of the team-os reader: the team-os block of AGENTS.md,
// exception markers and debt files.
// Pure functions: text in, data out. It imports only its siblings, so a Claude Code mod
// can use it as well as the validator (ADR 0028). Formats: templates/repo/agents-block.md
// and standard/rule-format.md.

import { toLines, fenceFlags } from "./markdown.mjs";
import { placeholderLines } from "./declarations.mjs";

export const BEGIN = "<!-- team-os:begin -->";
export const END = "<!-- team-os:end -->";

/** The block's lines: label, its rule, and whether it applies only to repositories with code. */
export const BLOCK_LINES = {
  "Standard": { rule: "TO-DCL-1", required: true },
  "Git identity for commits": { rule: "TO-DCL-3", required: true },
  "Verification policy": { rule: "TO-DCL-5", required: true, code: true },
  "Configuration module": { rule: "TO-DCL-7", required: true, code: true },
  "Review": { rule: "TO-DCL-10", required: true },
  "Work lives in": { rule: "TO-DCL-4" },
  "Language of this project's documents": { rule: "TO-DCL-2" },
  "Size limits": { rule: "TO-DCL-7" },
  "Layers": { rule: "TO-ARC-12" },
  "Production systems": { rule: "TO-DCL-6" },
};

/**
 * Finds the team-os block in an AGENTS.md text.
 * Returns null when there is no begin marker, or
 * { begin, end, fenced, extraBegins, lines: [{ label, value, line }], placeholders: [line] }.
 * The block starts at the first begin marker outside fenced code, or at the first one at all,
 * with `fenced` set. A value's trailing "(TO-…)" tag is removed.
 */
export function findBlock(text) {
  const lines = toLines(text);
  const fenced = fenceFlags(lines);
  const begins = [];
  lines.forEach((l, i) => {
    if (l.includes(BEGIN)) begins.push(i);
  });
  if (!begins.length) return null;
  const outside = begins.filter((i) => !fenced[i]);
  const start = outside.length ? outside[0] : begins[0];
  const isFenced = !outside.length;
  let end = null;
  for (let i = start + 1; i < lines.length; i++) {
    if (lines[i].includes(END)) {
      end = i;
      break;
    }
  }
  const stop = end === null ? lines.length : end;
  const out = [];
  let field = null;
  for (let i = start + 1; i < stop; i++) {
    const m = lines[i].match(/^- \*\*(.+?):\*\*\s?(.*)$/);
    if (m) {
      field = { label: m[1].trim(), value: m[2], line: i + 1 };
      out.push(field);
    } else if (field && /^\s+\S/.test(lines[i])) {
      field.value += "\n" + lines[i].trim();
    } else {
      field = null;
    }
  }
  for (const f of out) f.value = f.value.replace(/\s*\((?:TO|[A-Z][A-Z0-9]*)-[A-Z]+-\d+\)\s*$/, "").trim();
  const blockText = lines.slice(start, stop).join("\n");
  const placeholders = placeholderLines(blockText).map((l) => l + start);
  const extraBegins = begins.filter((i) => i !== start && (!isFenced || !fenced[i])).map((i) => i + 1);
  return { begin: start + 1, end: end === null ? null : end + 1, fenced: isFenced, extraBegins, lines: out, placeholders };
}

/** The project standard's path from the Standard line: a path, or null for none. */
export function projectStandard(value) {
  const m = String(value || "").match(/project\s+`([^`]+)`/);
  if (m) return m[1].trim().replace(/\/$/, "");
  return null;
}

/** The company and project prefixes the Standard line names. */
export function blockPrefix(value) {
  const m = String(value || "").match(/prefix\s+([A-Z][A-Z0-9]*)/);
  return m ? m[1] : null;
}

/** Exception markers in a file's text: [{ line, id, reason, decision, until }]. */
export function markers(text) {
  const out = [];
  toLines(text).forEach((l, i) => {
    const m = l.match(/team-os-exception:\s*(\S*)(.*)$/);
    if (!m) return;
    const rest = m[2];
    const reason = rest.match(/reason="([^"]*)"/);
    const decision = rest.match(/decision=(\S+)/);
    const until = rest.match(/until=(\S+)/);
    out.push({
      line: i + 1,
      id: m[1],
      reason: reason ? reason[1].trim() : null,
      decision: decision ? decision[1] : null,
      until: until ? until[1] : null,
    });
  });
  return out;
}

/** A debt file's entries: its non-empty lines that do not start with "#". */
export function debtEntries(text) {
  const out = [];
  toLines(text).forEach((l, i) => {
    const t = l.trim();
    if (!t || t.startsWith("#")) return;
    const until = t.match(/until=(\S+)/);
    out.push({ line: i + 1, text: t, until: until ? until[1] : null });
  });
  return out;
}

/** The files an Exceptions field names in backticks. */
export function exceptionFiles(value) {
  if (/^none\b/i.test(String(value || "").trim())) return [];
  return [...String(value || "").matchAll(/`([^`]+)`/g)].map((m) => m[1].replace(/^\.\//, ""));
}
