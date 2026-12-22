// git's arguments, for the guards. Pure: it imports nothing.
//
// parseGit(argv) returns { sub, opts, paths, pathAt, words, cd, gitDir, workTree, config, unreadable }:
//   sub       the subcommand, or null
//   opts      the canonical names of the options given, for the subcommands read here
//   paths     the words that are paths; pathAt their indexes in argv
//   words     every word after the subcommand, for the subcommands not read here
//   cd        the -C folders, in order
// See docs/initiatives/hooks/phases/F1-skeleton/PLAN.md.

const GLOBAL_FLAGS = new Set(["-p", "--paginate", "-P", "--no-pager", "--bare", "--no-optional-locks"]);
const GLOBAL_END = new Set(["--version", "-v", "--help", "-h", "--html-path", "--man-path", "--info-path"]);

// Each subcommand: short letters (with a value, or an optional attached value), long options, and
// the options that a prefix resolves to when it is a prefix of them (the guarded ones).
const TABLES = {
  add: {
    short: { n: "dry-run", v: "verbose", f: "force", i: "interactive", p: "patch", e: "edit", u: "update", A: "all", N: "intent-to-add" },
    shortValue: {},
    shortOptional: {},
    long: [
      "dry-run", "verbose", "force", "interactive", "patch", "edit", "update", "all", "no-all", "ignore-removal",
      "no-ignore-removal", "intent-to-add", "refresh", "ignore-errors", "ignore-missing", "no-warn-embedded-repo",
      "renormalize", "pathspec-file-nul", "sparse",
    ],
    longValue: ["chmod", "pathspec-from-file"],
    alias: { "no-ignore-removal": "all", "ignore-removal": "no-all" },
    guarded: ["all", "update"],
  },
  commit: {
    short: { a: "all", p: "patch", s: "signoff", n: "no-verify", v: "verbose", q: "quiet", e: "edit", i: "include", o: "only", z: "null" },
    shortValue: { m: "message", F: "file", C: "reuse-message", c: "reedit-message", t: "template" },
    shortOptional: { u: "untracked-files", S: "gpg-sign" },
    long: [
      "all", "include", "only", "interactive", "patch", "reset-author", "signoff", "no-signoff", "no-verify", "verify",
      "allow-empty", "allow-empty-message", "edit", "no-edit", "amend", "no-post-rewrite", "verbose", "quiet", "dry-run",
      "short", "branch", "porcelain", "long", "null", "status", "no-status", "no-gpg-sign", "pathspec-file-nul",
      "ahead-behind", "no-ahead-behind", "untracked-files", "gpg-sign",
    ],
    longValue: ["message", "file", "reuse-message", "reedit-message", "fixup", "squash", "author", "date", "template", "cleanup", "trailer", "pathspec-from-file"],
    alias: {},
    guarded: ["all", "no-verify"],
  },
};

/** The long option a written name stands for: exact, a prefix of a guarded one, or the only one it prefixes. */
function resolveLong(name, table) {
  const all = [...table.long, ...table.longValue];
  if (all.includes(name)) return name;
  const guarded = table.guarded.find((g) => g.startsWith(name));
  if (guarded) return guarded;
  const found = all.filter((o) => o.startsWith(name));
  return found.length === 1 ? found[0] : null;
}

function parseSub(argv, from, table) {
  const opts = new Set();
  const paths = [];
  const pathAt = [];
  let i = from;
  for (; i < argv.length; i++) {
    const w = argv[i];
    if (w === "--") {
      for (i++; i < argv.length; i++) { paths.push(argv[i]); pathAt.push(i); }
      break;
    }
    if (w.startsWith("--")) {
      const eq = w.indexOf("=");
      const written = w.slice(2, eq < 0 ? undefined : eq);
      const name = resolveLong(written, table);
      if (name && table.longValue.includes(name) && eq < 0) i++;
      if (name) opts.add(table.alias[name] ?? name);
      continue;
    }
    if (w.startsWith("-") && w.length > 1) {
      for (let k = 1; k < w.length; k++) {
        const ch = w[k];
        if (table.shortValue[ch]) {
          opts.add(table.shortValue[ch]);
          if (k === w.length - 1) i++;
          break;
        }
        if (table.shortOptional[ch]) {
          opts.add(table.shortOptional[ch]);
          break;
        }
        if (table.short[ch]) opts.add(table.short[ch]);
      }
      continue;
    }
    paths.push(w);
    pathAt.push(i);
  }
  return { opts, paths, pathAt };
}

/** Reads git's argv: argv[0] is "git". */
// git stage is git add under another name.
TABLES.stage = TABLES.add;

export function parseGit(argv) {
  const out = { sub: null, opts: new Set(), paths: [], pathAt: [], words: [], cd: [], cdAt: [], gitDir: null, workTree: null, config: [] };
  let i = 1;
  for (; i < argv.length && argv[i].startsWith("-"); i++) {
    const w = argv[i];
    if (w === "-C") { out.cdAt.push(i + 1); out.cd.push(argv[++i] ?? ""); continue; }
    if (w === "-c") { out.config.push(argv[++i] ?? ""); continue; }
    if (w.startsWith("-c") && w.length > 2 && !w.startsWith("--")) { out.config.push(w.slice(2)); continue; }
    if (w === "--git-dir" || w === "--work-tree") { out[w === "--git-dir" ? "gitDir" : "workTree"] = argv[++i] ?? ""; continue; }
    if (w.startsWith("--git-dir=")) { out.gitDir = w.slice(10); continue; }
    if (w.startsWith("--work-tree=")) { out.workTree = w.slice(12); continue; }
    if (GLOBAL_FLAGS.has(w)) continue;
    if (GLOBAL_END.has(w) || w.startsWith("--list-cmds")) return out;
    out.unreadable = `git's global option ${w}`;
    return out;
  }
  if (i >= argv.length) return out;
  out.sub = argv[i];
  const table = TABLES[out.sub];
  if (!table) {
    out.words = argv.slice(i + 1);
    return out;
  }
  Object.assign(out, parseSub(argv, i + 1, table));
  return out;
}
