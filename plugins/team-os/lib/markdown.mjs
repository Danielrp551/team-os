// The markdown part of the team-os reader.
// Pure functions: text in, data out. This file imports nothing, so a Claude Code
// mod can use it as well as the validator (ADR 0028).

/** Normalizes line endings to LF and drops a leading byte order mark. */
export function normalize(text) {
  return text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
}

/** Splits normalized text into lines. */
export function toLines(text) {
  return normalize(text).split("\n");
}

/**
 * For each line, whether it belongs to a fenced code block, fences included.
 * A fence is ``` or ~~~ at any indentation, closed by the same character.
 */
export function fenceFlags(lines) {
  const flags = new Array(lines.length).fill(false);
  let open = null;
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^\s*(`{3,}|~{3,})/);
    if (open) {
      flags[i] = true;
      if (m && m[1][0] === open[0] && m[1].length >= open.length) open = null;
    } else if (m) {
      flags[i] = true;
      open = m[1];
    }
  }
  return flags;
}

/** ATX headings outside fenced code: { level, text, line } with 1-based lines. */
export function headings(text) {
  const lines = toLines(text);
  const fenced = fenceFlags(lines);
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    if (fenced[i]) continue;
    const m = lines[i].match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (m) out.push({ level: m[1].length, text: m[2], line: i + 1 });
  }
  return out;
}

/** The anchor GitHub gives a heading, before the suffix for repeats. */
export function slug(heading) {
  return heading
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s/g, "-");
}

/** Every anchor of a document, with GitHub's -1, -2 suffixes for repeated headings. */
export function anchors(text) {
  const seen = new Map();
  const out = new Set();
  for (const h of headings(text)) {
    const base = slug(h.text);
    const n = seen.get(base) || 0;
    out.add(n === 0 ? base : `${base}-${n}`);
    seen.set(base, n + 1);
  }
  return out;
}

/** Replaces inline code spans with spaces of the same length, so positions hold. */
export function blankInlineCode(line) {
  return line.replace(/(`+)[^`]*?\1/g, (s) => " ".repeat(s.length));
}

/** Inline links outside fenced code and inline code: { target, line }. */
export function links(text) {
  const lines = toLines(text);
  const fenced = fenceFlags(lines);
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    if (fenced[i]) continue;
    const line = blankInlineCode(lines[i]);
    for (const m of line.matchAll(/\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) {
      out.push({ target: m[1], line: i + 1 });
    }
  }
  return out;
}
