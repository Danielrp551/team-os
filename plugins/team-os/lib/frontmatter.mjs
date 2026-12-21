// The frontmatter part of the team-os reader: the YAML subset that skill files use.
// Pure functions: text in, data out. It imports only its sibling, so a Claude Code mod
// can use it as well as the validator (ADR 0028).
//
// Read: top-level `key: value` lines; plain and quoted scalars; block scalars (| |- |+ > >- >+);
// dash lists and inline sequences of scalars; one-level maps.
// Rejected, with the line and the reason: tabs in indentation, anchors, aliases and tags,
// nesting deeper than one level, inline maps, repeated keys, a plain value holding ": " or " #",
// and a frontmatter that never closes.

import { toLines } from "./markdown.mjs";

class Rejected extends Error {
  constructor(line, reason) {
    super(reason);
    this.line = line;
  }
}

const KEY = /^([A-Za-z0-9_][A-Za-z0-9_.-]*):(?: (.*))?$/;
const indentOf = (s) => s.match(/^ */)[0].length;
const isBlank = (s) => s.trim() === "";

function scalar(raw, line) {
  const s = raw.trim();
  if (s === "") return "";
  if (/^[&*!]/.test(s)) throw new Rejected(line, "anchors, aliases and tags are not supported");
  if (s.startsWith("{")) throw new Rejected(line, "inline maps are not supported");
  if (s.startsWith('"')) {
    const m = s.match(/^"((?:[^"\\]|\\.)*)"$/);
    if (!m) throw new Rejected(line, "a double-quoted value must close on the same line");
    return m[1].replace(/\\(.)/g, (_, c) => ({ n: "\n", t: "\t", '"': '"', "\\": "\\", "/": "/" })[c] ?? c);
  }
  if (s.startsWith("'")) {
    const m = s.match(/^'((?:[^']|'')*)'$/);
    if (!m) throw new Rejected(line, "a single-quoted value must close on the same line");
    return m[1].replace(/''/g, "'");
  }
  if (s.includes(": ") || s.endsWith(":")) throw new Rejected(line, 'a plain value holds ": "; quote it');
  if (s.includes(" #")) throw new Rejected(line, 'a plain value holds " #"; quote it');
  return s;
}

function inlineSequence(raw, line) {
  const s = raw.trim();
  if (!s.endsWith("]")) throw new Rejected(line, "an inline sequence must close on the same line");
  const inner = s.slice(1, -1).trim();
  if (inner === "") return [];
  const items = [];
  let cur = "";
  let quote = null;
  for (const ch of inner) {
    if (quote) {
      cur += ch;
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
    } else if (ch === "[" || ch === "{") {
      throw new Rejected(line, "nested sequences and maps are not supported");
    } else if (ch === ",") {
      items.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  items.push(cur);
  return items.map((it) => scalar(it, line));
}

function blockScalar(header, rows, line) {
  const m = header.match(/^([|>])([+-]?)$/);
  if (!m) throw new Rejected(line, `the block scalar header "${header}" is not supported`);
  const [, style, chomp] = m;
  const first = rows.find((r) => !isBlank(r.text));
  if (!first) return "";
  const indent = indentOf(first.text);
  const lines = rows.map((r) => {
    if (isBlank(r.text)) return "";
    if (indentOf(r.text) < indent) throw new Rejected(r.line, "a block scalar line is indented less than the first one");
    return r.text.slice(indent);
  });
  let trailing = 0;
  while (lines.length && lines[lines.length - 1] === "") {
    lines.pop();
    trailing++;
  }
  let body;
  if (style === "|") {
    body = lines.join("\n");
  } else {
    body = "";
    for (let i = 0; i < lines.length; i++) {
      const cur = lines[i];
      if (i === 0) body = cur;
      else if (cur === "") body += "\n";
      else if (lines[i - 1] === "") body += cur;
      else body += " " + cur;
    }
  }
  if (chomp === "-") return body;
  if (chomp === "+") return body + "\n".repeat(trailing + 1);
  return body + "\n";
}

/**
 * Parses the frontmatter of a markdown file.
 * Returns { ok: true, fields, bodyStart, bodyLines } or { ok: false, line, reason }.
 * `fields` maps each key to { value, line }, where value is a string, an array of strings,
 * or an object of strings. `bodyStart` is the 1-based line after the closing `---`.
 */
export function parseFrontmatter(text) {
  const lines = toLines(text);
  if (lines[0] !== "---") return { ok: false, line: 1, reason: "the file does not start with a --- frontmatter" };
  const close = lines.indexOf("---", 1);
  if (close < 0) return { ok: false, line: 1, reason: "the frontmatter never closes with ---" };

  const fields = new Map();
  try {
    let i = 1;
    while (i < close) {
      const raw = lines[i];
      const lineNo = i + 1;
      if (isBlank(raw) || raw.startsWith("#")) {
        i++;
        continue;
      }
      if (/^[ \t]*\t/.test(raw)) throw new Rejected(lineNo, "tabs are not allowed in indentation");
      if (raw.startsWith(" ")) throw new Rejected(lineNo, "an indented line belongs to no key");
      const m = raw.match(KEY);
      if (!m) throw new Rejected(lineNo, "the line is not a `key: value` line");
      const key = m[1];
      if (fields.has(key)) throw new Rejected(lineNo, `the key "${key}" is repeated`);
      const rest = (m[2] || "").trim();

      const rows = [];
      let j = i + 1;
      while (j < close && (isBlank(lines[j]) || /^[ \t]/.test(lines[j]))) {
        if (/^ *\t/.test(lines[j])) throw new Rejected(j + 1, "tabs are not allowed in indentation");
        rows.push({ text: lines[j], line: j + 1 });
        j++;
      }
      const content = rows.filter((r) => !isBlank(r.text));

      let value;
      if (rest.startsWith("|") || rest.startsWith(">")) {
        value = blockScalar(rest, rows, lineNo);
      } else if (rest.startsWith("[")) {
        if (content.length) throw new Rejected(content[0].line, "an inline sequence takes no indented lines");
        value = inlineSequence(rest, lineNo);
      } else if (rest !== "") {
        if (content.some((r) => /^\s+- /.test(r.text) || KEY.test(r.text.trim()))) {
          throw new Rejected(content[0].line, "a value cannot also hold a list or a map");
        }
        if (/^[&*!]/.test(rest) || rest.startsWith('"') || rest.startsWith("'") || content.length === 0) {
          if (content.length) throw new Rejected(content[0].line, "a quoted value must close on its own line");
          value = scalar(rest, lineNo);
        } else {
          value = scalar([rest, ...content.map((r) => r.text.trim())].join(" "), lineNo);
        }
      } else if (content.length === 0) {
        value = "";
      } else {
        const indent = indentOf(content[0].text);
        if (content.some((r) => indentOf(r.text) !== indent)) {
          const deeper = content.find((r) => indentOf(r.text) !== indent);
          throw new Rejected(deeper.line, "nesting deeper than one level is not supported");
        }
        if (/^\s*- ?/.test(content[0].text)) {
          value = content.map((r) => {
            const item = r.text.match(/^\s*-(?: (.*))?$/);
            if (!item) throw new Rejected(r.line, "a list holds only `- item` lines");
            const v = item[1] || "";
            if (KEY.test(v.trim()) && !/^["']/.test(v.trim())) throw new Rejected(r.line, "nesting deeper than one level is not supported");
            return scalar(v, r.line);
          });
        } else {
          value = {};
          for (const r of content) {
            const km = r.text.trim().match(KEY);
            if (!km) throw new Rejected(r.line, "a map holds only `key: value` lines");
            if (Object.prototype.hasOwnProperty.call(value, km[1])) throw new Rejected(r.line, `the key "${km[1]}" is repeated`);
            if (!km[2] || km[2].trim() === "") throw new Rejected(r.line, "nesting deeper than one level is not supported");
            if (/^[|>[]/.test(km[2].trim())) throw new Rejected(r.line, "nesting deeper than one level is not supported");
            value[km[1]] = scalar(km[2], r.line);
          }
        }
      }
      fields.set(key, { value, line: lineNo });
      i = j;
    }
  } catch (e) {
    if (e instanceof Rejected) return { ok: false, line: e.line, reason: e.message };
    throw e;
  }

  const body = lines.slice(close + 1);
  if (body.length && body[body.length - 1] === "") body.pop();
  return { ok: true, fields, bodyStart: close + 2, bodyLines: body.length };
}
