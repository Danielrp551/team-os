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
  const table = Object.hasOwn(TABLES, out.sub) ? TABLES[out.sub] : undefined;
  if (!table) {
    out.words = argv.slice(i + 1);
    return out;
  }
  Object.assign(out, parseSub(argv, i + 1, table));
  return out;
}

// ---------------------------------------------------------------------------------------------
// F2: pushes and skipped hooks. See docs/initiatives/hooks/phases/F2-carried-hooks-push/PLAN.md.

const PUSH = {
  short: { n: "dry-run", d: "delete", f: "force", u: "set-upstream", q: "quiet", v: "verbose", 4: "ipv4", 6: "ipv6" },
  shortValue: { o: "push-option" },
  long: [
    "all", "branches", "mirror", "prune", "dry-run", "porcelain", "delete", "tags", "follow-tags", "no-follow-tags",
    "signed", "no-signed", "atomic", "no-atomic", "force-with-lease", "no-force-with-lease", "force", "force-if-includes",
    "no-force-if-includes", "set-upstream", "thin", "no-thin", "quiet", "verbose", "progress", "no-progress",
    "no-recurse-submodules", "verify", "no-verify", "ipv4", "ipv6",
    // the negations git accepts
    "no-tags", "no-force", "no-mirror", "no-all", "no-branches", "no-prune", "no-dry-run", "no-delete", "no-porcelain",
    "no-set-upstream", "no-quiet", "no-verbose", "no-ipv4", "no-ipv6", "no-push-option", "no-receive-pack", "no-exec", "no-repo",
  ],
  // options whose value may only be attached with "="
  longOptional: ["signed", "force-with-lease", "recurse-submodules"],
  longValue: ["push-option", "receive-pack", "exec", "repo", "recurse-submodules"],
};

function resolvePushLong(name) {
  const all = [...new Set([...PUSH.long, ...PUSH.longValue, ...PUSH.longOptional])];
  if (all.includes(name)) return name;
  const found = all.filter((o) => o.startsWith(name));
  return found.length === 1 ? found[0] : null;
}

/**
 * Reads `git push`'s words, after the subcommand. Returns
 * { opts, remote, refspecs, refspecAt, unreadable } where opts holds canonical option names and
 * refspecAt the index of each refspec in words.
 */
export function parsePush(words) {
  const opts = new Set();
  const plain = [];
  const plainAt = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (w === "-h" || w === "--help") return { opts: new Set(["dry-run"]), remote: null, refspecs: [], refspecAt: [] }; // help runs nothing
    if (w === "--") { for (let j = i + 1; j < words.length; j++) { plain.push(words[j]); plainAt.push(j); } break; }
    if (w.startsWith("--")) {
      const eq = w.indexOf("=");
      const written = w.slice(2, eq < 0 ? undefined : eq);
      const name = resolvePushLong(written);
      if (!name) return { opts, remote: null, refspecs: [], unreadable: `git push's option --${written}` };
      if (PUSH.longValue.includes(name) && !PUSH.longOptional.includes(name) && eq < 0) i++;
      // a negation undoes the option before it, as git reads them in order
      if (name.startsWith("no-") && name !== "no-verify") opts.delete(name.slice(3));
      opts.add(name);
      continue;
    }
    if (w.startsWith("-") && w.length > 1) {
      for (let k = 1; k < w.length; k++) {
        const ch = w[k];
        if (PUSH.shortValue[ch]) { opts.add(PUSH.shortValue[ch]); if (k === w.length - 1) i++; break; }
        if (!PUSH.short[ch]) return { opts, remote: null, refspecs: [], unreadable: `git push's option -${ch}` };
        opts.add(PUSH.short[ch]);
      }
      continue;
    }
    plain.push(w);
    plainAt.push(i);
  }
  return { opts, remote: plain[0] ?? null, refspecs: plain.slice(1), refspecAt: plainAt.slice(1) };
}

/**
 * A refspec's destination: { force, del, dst, wildcard }. dst is null for HEAD, to be read as the current
 * branch; a destination under refs/heads/ loses that prefix; one under another refs/ keeps it.
 */
export function readRefspec(spec) {
  let s = spec;
  const force = s.startsWith("+");
  if (force) s = s.slice(1);
  const colon = s.indexOf(":");
  const src = colon < 0 ? s : s.slice(0, colon);
  let dst = colon < 0 ? s : s.slice(colon + 1);
  const del = colon >= 0 && src === "";
  if (dst === "" && colon >= 0) dst = src;
  const wildcard = s.includes("*");
  if (/^HEAD$/i.test(dst) || dst === "@") dst = null;
  else if (dst.startsWith("refs/heads/")) dst = dst.slice(11);
  return { force, del, dst, wildcard };
}

const HOOKED = new Set(["commit", "push", "merge", "pull", "rebase", "am"]);
// Options of merge, pull and rebase whose value is the next word, so a message cannot pass for a flag.
const HOOK_VALUE = new Set(["-m", "-F", "-s", "-X", "--message", "--file", "--strategy", "--strategy-option", "--onto", "--exec", "-x", "--into-name", "--cleanup"]);
const AM_SHORT = /^-[skcmqun3i]+$/;

/** Whether this git command skips its hooks, and how: a short text, or null. */
export function skipsHooks(git, env = {}) {
  if (!HOOKED.has(git.sub)) return null;
  const config = [...git.config];
  const count = Number(env.GIT_CONFIG_COUNT);
  if (Number.isInteger(count) && count > 0) {
    for (let n = 0; n < count && n < 100; n++) {
      if (env[`GIT_CONFIG_KEY_${n}`] !== undefined) config.push(`${env[`GIT_CONFIG_KEY_${n}`]}=${env[`GIT_CONFIG_VALUE_${n}`] ?? ""}`);
    }
  }
  if (config.some((c) => /^core\.hookspath(=|$)/i.test(c))) return "`core.hooksPath` set on the command";
  if (env.HUSKY === "0") return "`HUSKY=0`";
  if (env.LEFTHOOK === "0" || /^false$/i.test(env.LEFTHOOK ?? "")) return "`LEFTHOOK` turned off";
  if (env.SKIP !== undefined && env.SKIP !== "") return "`SKIP=` naming hooks to skip";
  if (git.sub === "commit") return git.opts.has("no-verify") ? "`--no-verify`" : null;
  if (git.sub === "push") return git.push && git.push.opts.has("no-verify") ? "`--no-verify`" : null;
  const words = git.words;
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (w === "--") break;
    if (HOOK_VALUE.has(w)) { i++; continue; }
    if (w.startsWith("--no-v") && "--no-verify".startsWith(w.split("=")[0])) return "`--no-verify`";
    if (git.sub === "am" && AM_SHORT.test(w) && w.includes("n")) return "`git am -n`";
  }
  return null;
}
