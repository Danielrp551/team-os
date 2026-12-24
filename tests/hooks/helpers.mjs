// Shared helpers for the hooks' tests: a fake filesystem and an invented team-os block.

/** A minimal team-os block, as adopt-repo writes it, for an invented company. */
export const BLOCK = [
  "<!-- team-os:begin -->",
  "- **Standard:** core team-os 0.0.30 · company acme-team-os · project `docs/standard/`, prefix ACME, lead Ana (TO-DCL-1)",
  "- **Git identity for commits:** ana@acme.example (TO-DCL-3)",
  "<!-- team-os:end -->",
].join("\n");

const key = (p) => {
  const s = String(p).replace(/\\/g, "/").replace(/\/+$/, "");
  return /^[A-Za-z]:/.test(s) ? s.toLowerCase() : s;
};

/**
 * A fake io for lib/where.mjs. Keys ending in "/" are folders, other keys are files with their text.
 * Every parent of a key is a folder too.
 */
export function fakeIo(entries) {
  const files = new Map();
  const dirs = new Set();
  const addParents = (k) => {
    for (let i = k.lastIndexOf("/"); i > 0; i = k.lastIndexOf("/", i - 1)) dirs.add(k.slice(0, i));
  };
  for (const [p, text] of Object.entries(entries)) {
    const k = key(p);
    if (p.endsWith("/")) dirs.add(k);
    else files.set(k, text);
    addParents(k);
  }
  const reads = [];
  return {
    reads,
    async kind(p) {
      const k = key(p);
      return files.has(k) ? "file" : dirs.has(k) ? "dir" : null;
    },
    async read(p) {
      const k = key(p);
      reads.push(k);
      if (files.has(k)) return files.get(k);
      const e = new Error(dirs.has(k) ? `EISDIR: ${p}` : `ENOENT: ${p}`);
      throw e;
    },
    /** A folder's direct children: [{ name, kind }]. */
    async list(p) {
      const k = key(p);
      if (!dirs.has(k)) throw new Error(`ENOENT: ${p}`);
      const out = new Map();
      for (const f of files.keys()) if (f.startsWith(`${k}/`) && !f.slice(k.length + 1).includes("/")) out.set(f.slice(k.length + 1), "file");
      for (const d of dirs) if (d.startsWith(`${k}/`) && !d.slice(k.length + 1).includes("/")) out.set(d.slice(k.length + 1), "dir");
      return [...out].map(([name, kind]) => ({ name, kind }));
    },
  };
}
