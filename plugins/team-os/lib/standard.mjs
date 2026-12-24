// The standard's files (F4): a file is part of the standard when one of its first five lines, outside a
// fence, is the header the validator reads (lib/rules.mjs). Pure: it imports nothing.
// See docs/initiatives/hooks/phases/F4-everywhere/PLAN.md and ADR 0031.

// Groups that cannot cross a `·`, so a long line is read in linear time.
export const HEADER = /^Level:([^·]*)·[ \t]*Prefix:([^·]*)·[ \t]*Owner:(.*)$/;

/** Whether a text is a file of the standard: its header in the first five lines, outside a fence. */
export function hasHeader(text) {
  const lines = String(text ?? "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split("\n").slice(0, 5);
  let fenced = false;
  for (const l of lines) {
    if (/^\s*(```|~~~)/.test(l)) { fenced = !fenced; continue; }
    // a template's header still holds its {{placeholders}}: it is a mold, not the standard
    if (!fenced && HEADER.test(l)) return !l.includes("{{");
  }
  return false;
}

/** Whether a path is a test fixture, whose headers are invented. */
export const isFixture = (path) => /(^|[\\/])fixtures[\\/]/i.test(String(path));
