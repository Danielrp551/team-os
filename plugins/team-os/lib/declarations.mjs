// The declarations part of the team-os reader: a company's declarations file, core.lock,
// and placeholders left from a template.
// Pure functions: text in, data out. It imports only its sibling, so a Claude Code mod
// can use it as well as the validator (ADR 0028). Formats: templates/instance/declarations.md
// and skills/create-instance/references/instance-layout.md.

import { toLines, fenceFlags, blankInlineCode } from "./markdown.mjs";

const SECTION = /^## (TO-DCL-(\d+)) · (.*)$/;
const FIELD = /^- \*\*(.+?):\*\*\s?(.*)$/;

/**
 * The lines that hold a `{{…}}` placeholder outside inline code, fenced code and HTML comments,
 * and not preceded by `// The declarations part of the team-os reader: a company's declarations file, core.lock,
// and placeholders left from a template.
// Pure functions: text in, data out. It imports only its sibling, so a Claude Code mod
// can use it as well as the validator (ADR 0028). Formats: templates/instance/declarations.md
// and skills/create-instance/references/instance-layout.md.

import { toLines, fenceFlags, blankInlineCode } from "./markdown.mjs";

const SECTION = /^## (TO-DCL-(\d+)) · (.*)$/;
const FIELD = /^- \*\*(.+?):\*\*\s?(.*)$/;

/**
, so a `${{ … }}` expression is not one.
 * Returns 1-based line numbers.
 */
export function placeholderLines(text) {
  const lines = toLines(text);
  const fenced = fenceFlags(lines);
  const out = [];
  let inComment = false;
  for (let i = 0; i < lines.length; i++) {
    if (fenced[i]) continue;
    let line = blankInlineCode(lines[i]);
    let visible = "";
    let rest = line;
    while (rest.length) {
      if (inComment) {
        const end = rest.indexOf("-->");
        if (end < 0) {
          rest = "";
        } else {
          rest = rest.slice(end + 3);
          inComment = false;
        }
      } else {
        const start = rest.indexOf("<!--");
        if (start < 0) {
          visible += rest;
          rest = "";
        } else {
          visible += rest.slice(0, start);
          rest = rest.slice(start + 4);
          inComment = true;
        }
      }
    }
    if (/(^|[^$])\{\{[^{}\n]*\}\}/.test(visible)) out.push(i + 1);
  }
  return out;
}

/** Whether a markdown text is a declarations file: TO-DCL sections, outside fenced code. */
export function looksLikeDeclarations(text) {
  const lines = toLines(text);
  const fenced = fenceFlags(lines);
  return lines.some((l, i) => !fenced[i] && SECTION.test(l));
}

/**
 * Parses a declarations file.
 * Returns { sections: [{ id, n, title, line, fields }] }, where each field is
 * { name, value, line }. A field's value is its line and the indented lines under it;
 * a blank line or a heading ends it.
 */
export function parseDeclarations(text) {
  const lines = toLines(text);
  const fenced = fenceFlags(lines);
  const sections = [];
  let current = null;
  let field = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (fenced[i]) {
      field = null;
      continue;
    }
    const s = line.match(SECTION);
    if (s) {
      current = { id: s[1], n: Number(s[2]), title: s[3].trim(), line: i + 1, fields: [] };
      sections.push(current);
      field = null;
      continue;
    }
    if (/^#{1,6}\s/.test(line)) {
      current = null;
      field = null;
      continue;
    }
    if (!current) continue;
    const f = line.match(FIELD);
    if (f) {
      field = { name: f[1].trim(), value: f[2].trim(), line: i + 1 };
      current.fields.push(field);
    } else if (field && /^\s+\S/.test(line)) {
      field.value = (field.value + "\n" + line.trim()).trim();
    } else {
      field = null;
    }
  }
  return { sections };
}

/**
 * Parses core.lock: one `key: value` per line, split at the first ": ".
 * Returns { keys: Map key -> { value, line }, repeated: [{ key, line }] }.
 */
export function parseLock(text) {
  const keys = new Map();
  const repeated = [];
  toLines(text).forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith("#")) return;
    const at = line.indexOf(": ");
    const key = (at < 0 ? line.replace(/:$/, "") : line.slice(0, at)).trim();
    const value = at < 0 ? "" : line.slice(at + 2).trim();
    if (keys.has(key)) repeated.push({ key, line: i + 1 });
    else keys.set(key, { value, line: i + 1 });
  });
  return { keys, repeated };
}

/** Reduces a repository reference to owner/name, lower case. */
export function repoSlug(ref) {
  return String(ref || "")
    .trim()
    .replace(/^https?:\/\/github\.com\//i, "")
    .replace(/^git@github\.com:/i, "")
    .replace(/\.git$/i, "")
    .replace(/\/$/, "")
    .toLowerCase();
}

/**
 * Reads the runbook field's value: { kind: "none" }, { kind: "placeholder" },
 * or { kind: "path", path, link } where `link` says it came from a markdown link.
 */
export function runbookPath(value) {
  let v = String(value || "").split("\n")[0].trim();
  if (/\{\{[^{}]*\}\}/.test(v)) return { kind: "placeholder" };
  const link = v.match(/^\[[^\]]*\]\(([^)\s]+)\)\.?$/);
  if (link) return { kind: "path", path: link[1].replace(/#.*$/, ""), link: true };
  v = v.replace(/^`(.*)`\.?$/, "$1").replace(/\.$/, "").replace(/#.*$/, "").trim();
  if (/^none$/i.test(v)) return { kind: "none" };
  return { kind: "path", path: v, link: false };
}
