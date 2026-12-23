// The guards: from a call and its context to refuse, ask or pass, with the rule and the reason.
// Pure: it imports only the reader's own files, and reads files only through the io it is given.
// F1: staging everything (TO-GIT-2) and commands that cannot be read (D-2).
// F2: commands carried by other commands, skipped hooks (TO-GIT-5) and rewritten branches (TO-GIT-4).
// The mod, not this module, turns a first ask into a refusal (D-7, D-8; lib/once.mjs).
// See docs/initiatives/hooks/spec.md and docs/initiatives/hooks/phases/F2-carried-hooks-push/PLAN.md.

import { readCommand, stepOf } from "./shell.mjs";
import { parseGit, parsePush, readRefspec, skipsHooks } from "./git-args.mjs";
import { placeEach, repoOf, adoptionOf, joinPath, samePath, memoIo, pathKey, branchOf, sharedOf, isShared } from "./where.mjs";

const RANK = { pass: 0, ask: 1, refuse: 2 };

/** `git` as a word: not inside github, .gitignore, gitleaks or digit. */
export const GIT_WORD = /(^|[^A-Za-z0-9_.-])git(?![A-Za-z0-9_-])/i;
/** PowerShell given an encoded command, whose text holds no readable `git`. */
const ENCODED = /(^|[^A-Za-z0-9_-])(powershell|pwsh)(\.exe)?["']?\s[\s\S]*?[-/](e|ec|en[a-z]*)\s/i;

/**
 * Whether a command may concern a guard. A command that holds no guarded word is decided without
 * reading a file: a quick reject, as the most adopted command guards do (research §4).
 */
export const concerns = (text) => GIT_WORD.test(text) || ENCODED.test(text);

const refuse = (rule, reason) => ({ answer: "refuse", rule, reason });
const ask = (rule, reason) => ({ answer: "ask", rule, reason });
const PASS = { answer: "pass" };
const most = (a, b) => (RANK[b.answer] > RANK[a.answer] ? b : a);

const READABLE = "Write it so it can be read: spell out values instead of variables, and run git directly rather than through another program.";
const unreadable = (why, rule = "TO-GIT-2") =>
  ask(rule, `${rule}: this command could not be read (${why}), so team-os cannot tell what git would do. ${READABLE}`);

const STAGE_BY_PATH = "Name each file you changed: `git add <path>`.";

// ------------------------------------------------------------------------------------------------
// Commands carried by another command (AE22). They are expanded into steps before the folders are
// worked out, so `eval "cd x"` moves the folder and `bash -c "cd x"` does not.

const MAX_DEPTH = 4;
const SHELLS = new Set(["bash", "sh", "zsh", "dash", "ksh"]);
const PWSH = new Set(["powershell", "pwsh"]);

/** One wrapper's options: flags, options with a value, the ones that change the folder or end without running. */
const WRAPPERS = {
  env: { flags: "i0v", value: "uCS", long: { "ignore-environment": 0, null: 0, debug: 0, unset: 1, chdir: 1, "split-string": 1 }, cd: ["C", "chdir"], split: ["S", "split-string"], assigns: true },
  sudo: { flags: "AbEHKknPSsiVvBN", value: "CghprtTUuD", long: { "preserve-env": 0, login: 0, shell: 0, "non-interactive": 0, stdin: 0, askpass: 0, background: 0, "set-home": 0, "preserve-groups": 0, user: 1, group: 1, prompt: 1, chdir: 1, "close-from": 1, host: 1, role: 1, type: 1, "other-user": 1, "command-timeout": 1 }, cd: ["D", "chdir"], none: ["l", "list", "e", "edit", "h", "help", "V", "version", "K", "k", "v", "validate", "remove-timestamp", "reset-timestamp"], assigns: true },
  doas: { flags: "ns", value: "uC", long: {}, none: ["L", "C"] },
  timeout: { flags: "v", value: "sk", long: { signal: 1, "kill-after": 1, "preserve-status": 0, foreground: 0, verbose: 0 }, operands: 1 },
  nohup: { flags: "", value: "", long: {} },
  time: { flags: "paqv", value: "fo", long: { portability: 0, append: 0, quiet: 0, verbose: 0, format: 1, output: 1 } },
  nice: { flags: "", value: "n", long: { adjustment: 1 }, numeric: true },
  ionice: { flags: "tP", value: "cnpu", long: { class: 1, classdata: 1, pid: 1, pgid: 1, uid: 1, ignore: 0 }, none: ["p", "pid", "P", "pgid", "u", "uid"] },
  chrt: { flags: "abdefiormRv", value: "TPD", long: { "all-tasks": 0, batch: 0, deadline: 0, fifo: 0, idle: 0, other: 0, rr: 0, "reset-on-fork": 0, max: 0, verbose: 0, "sched-runtime": 1, "sched-period": 1, "sched-deadline": 1, pid: 0 }, operands: 1, none: ["p", "pid", "m", "max"] },
  taskset: { flags: "ac", value: "", long: { "all-tasks": 0, "cpu-list": 0, pid: 0 }, operands: 1, none: ["p", "pid"] },
  stdbuf: { flags: "", value: "ioe", long: { input: 1, output: 1, error: 1 } },
  command: { flags: "p", value: "", long: {}, none: ["v", "V"] },
  builtin: { flags: "", value: "", long: {} },
  exec: { flags: "cl", value: "a", long: {} },
  xargs: { flags: "0rtpx", value: "adEeIiLlnPs", long: { null: 0, "no-run-if-empty": 0, verbose: 0, interactive: 0, exit: 0, "open-tty": 0, "arg-file": 1, delimiter: 1, eof: 1, replace: 1, "max-lines": 1, "max-args": 1, "max-procs": 1, "max-chars": 1, "process-slot-var": 1 }, appended: true },
};

/**
 * Reads a wrapper's own words. Returns { at, env, cd, split } where at is the index of the command it
 * runs, or { none: true } when it runs no command, or { why } when a word cannot be read.
 */
function readWrapper(table, argv, dynamic) {
  const env = {};
  let cd = null;
  let split = null;
  let operands = table.operands ?? 0;
  let i = 1;
  const takes = (name, value) => {
    if (table.cd && table.cd.includes(name)) cd = value;
    if (table.split && table.split.includes(name)) split = value;
    if (name === "u" || name === "unset") delete env[value];
  };
  for (; i < argv.length; i++) {
    const w = argv[i];
    if (dynamic[i] && w.startsWith("-")) return { why: `an option of ${argv[0]} is built when the command runs` };
    if (w === "--") { i++; break; }
    if (w === "-" && argv[0] === "env") continue;
    if (w.startsWith("--")) {
      const eq = w.indexOf("=");
      const name = w.slice(2, eq < 0 ? undefined : eq);
      if (table.none && table.none.includes(name)) return { none: true };
      if (!(name in table.long)) return { why: `${argv[0]}'s option --${name}` };
      if (table.long[name] === 1) {
        const value = eq < 0 ? argv[++i] : w.slice(eq + 1);
        if (value === undefined) return { why: `${argv[0]}'s option --${name} has no value` };
        takes(name, value);
      }
      continue;
    }
    if (w.startsWith("-") && w.length > 1) {
      if (table.numeric && /^-\d+$/.test(w)) continue;
      for (let k = 1; k < w.length; k++) {
        const ch = w[k];
        if (table.none && table.none.includes(ch)) return { none: true };
        if (table.value.includes(ch)) {
          const value = k < w.length - 1 ? w.slice(k + 1) : argv[++i];
          if (value === undefined) return { why: `${argv[0]}'s option -${ch} has no value` };
          takes(ch, value);
          break;
        }
        if (!table.flags.includes(ch)) return { why: `${argv[0]}'s option -${ch}` };
      }
      continue;
    }
    if (table.assigns) {
      const m = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/s.exec(w);
      if (m) { if (!dynamic[i]) env[m[1]] = m[2]; continue; }
    }
    if (operands > 0) { operands--; continue; }
    break;
  }
  if (i >= argv.length && split === null) return { none: true };
  return { at: i, env, cd, split };
}

/** The command a run carries: a wrapper's, a shell's script, an evaluator's text; or null. */
function carriedBy(run) {
  const [name, ...args] = run.argv;
  const dyn = run.dynamic.slice(1);
  if (WRAPPERS[name]) return { wrapper: WRAPPERS[name] };
  if (SHELLS.has(name)) {
    for (let k = 0; k < args.length; k++) {
      const a = args[k];
      if (a === "--") return k + 1 < args.length ? { script: k + 2 } : run.input !== undefined ? { text: run.input, shell: "bash" } : { stdin: true };
      if (/^-[A-Za-z]*c[A-Za-z]*$/.test(a)) {
        let j = k + 1;
        while (j < args.length && /^[-+]/.test(args[j])) j++;
        return j < args.length ? { textAt: j + 1, shell: "bash" } : { why: `${name} -c has no script` };
      }
      if (/^[-+]o$/.test(a) || a === "-O" || a === "--rcfile" || a === "--init-file") { k++; continue; }
      if (/^[-+]/.test(a)) continue;
      return { script: k + 1 }; // a script file: accepted risk (spec)
    }
    return run.input !== undefined ? { text: run.input, shell: "bash" } : { stdin: true };
  }
  if (PWSH.has(name)) {
    for (let k = 0; k < args.length; k++) {
      const a = args[k];
      if (/^[-/](c|com\w*)$/i.test(a)) {
        const rest = args.slice(k + 1);
        if (rest.length === 1 && rest[0] === "-") return run.input !== undefined ? { text: run.input, shell: "powershell" } : { stdin: true };
        if (dyn.slice(k + 1).some(Boolean)) return { why: `the text ${name} runs is built when the command runs` };
        return { text: rest.join(" "), shell: "powershell" };
      }
      if (/^[-/](e|ec|en\w*)$/i.test(a)) {
        const text = decodeUtf16Base64(args[k + 1] ?? "");
        return text === null ? { why: `${name}'s encoded command cannot be decoded` } : { text, shell: "powershell" };
      }
      if (/^[-/](f|fi\w*)$/i.test(a)) return { script: k + 2 };
      if (/^[-/](wd|workingdirectory|wo\w*)$/i.test(a)) { k++; continue; }
      if (/^[-/](ex\w*|ep|w|win\w*|inputformat|if|outputformat|of|o|config\w*|v|ver\w*|psconsolefile|custompipename|settings\w*)$/i.test(a)) { k++; continue; }
      if (/^[-/]/.test(a)) continue;
      // Windows PowerShell runs a positional argument as a command; pwsh runs it as a file
      if (name === "pwsh") return { script: k + 1 };
      if (dyn.slice(k).some(Boolean)) return { why: `the text ${name} runs is built when the command runs` };
      return { text: args.slice(k).join(" "), shell: "powershell" };
    }
    return run.input !== undefined ? { text: run.input, shell: "powershell" } : null;
  }
  if (name === "cmd") {
    const k = args.findIndex((a) => /^\/+[ck]$/i.test(a));
    if (k < 0) return null;
    if (dyn.slice(k + 1).some(Boolean)) return { why: "the text cmd runs is built when the command runs" };
    return { text: args.slice(k + 1).join(" "), shell: "cmd" };
  }
  if (name === "eval") {
    if (dyn.some(Boolean)) return { why: "the text eval runs is built when the command runs" };
    return { text: args.join(" "), shell: "bash", inline: true };
  }
  if (name === "invoke-expression" || name === "iex") {
    const rest = /^-c(ommand)?$/i.test(args[0] ?? "") ? args.slice(1) : args;
    const restDyn = rest === args ? dyn : dyn.slice(1);
    if (restDyn.some(Boolean)) return { why: `the text ${name} runs is built when the command runs` };
    return { text: rest.join(" "), shell: "powershell", inline: true };
  }
  if (name === "find") {
    const k = args.findIndex((a) => /^-(exec|execdir|ok|okdir)$/.test(a));
    if (k < 0) return null;
    let end = args.findIndex((a, j) => j > k && (a === ";" || a === "+"));
    if (end < 0) end = args.length;
    return { slice: [k + 2, end + 1], appended: true };
  }
  return null;
}

/** Base64 of UTF-16LE text, as PowerShell's -EncodedCommand takes it; null when it is not. Pure. */
function decodeUtf16Base64(s) {
  const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const clean = s.replace(/=+$/, "");
  if (!clean.length || /[^A-Za-z0-9+/]/.test(clean)) return null;
  const bytes = [];
  let bits = 0;
  let acc = 0;
  for (const ch of clean) {
    acc = (acc << 6) | ABC.indexOf(ch);
    bits += 6;
    if (bits >= 8) { bits -= 8; bytes.push((acc >> bits) & 0xff); }
  }
  if (bytes.length % 2) return null;
  let out = "";
  for (let k = 0; k < bytes.length; k += 2) out += String.fromCharCode(bytes[k] | (bytes[k + 1] << 8));
  return out;
}

const sub = (run, from, to = run.argv.length) => ({
  kind: "run",
  argv: run.argv.slice(from, to),
  dynamic: run.dynamic.slice(from, to),
  globbed: run.globbed.slice(from, to),
  env: { ...run.env },
  ...(run.input !== undefined ? { input: run.input } : {}),
  ...(run.subText ? { subText: Object.fromEntries(Object.entries(run.subText).filter(([k]) => k >= from && k < to).map(([k, v]) => [k - from, v])) } : {}),
});

const withEnv = (steps, env) =>
  steps.map((s) => (s.kind === "scope" ? { ...s, steps: withEnv(s.steps, env) } : s.kind === "run" ? { ...s, env: { ...env, ...s.env } } : s));

const marked = (run, why) => ({ ...run, unreadable: why });

/** Expands every carried command into the steps it runs, at most MAX_DEPTH levels deep. */
function expand(steps, depth) {
  const out = [];
  for (const s of steps) {
    if (s.kind === "scope") { out.push({ kind: "scope", steps: expand(s.steps, depth) }); continue; }
    if (s.kind !== "run") { out.push(s); continue; }
    const assign = /^\$env:([A-Za-z_][A-Za-z0-9_]*)=(.*)$/is.exec(s.argv.length === 1 ? s.argv[0] : "");
    if (assign) { out.push({ kind: "assign", name: assign[1], value: assign[2] }); continue; }
    if (s.argv[0] === "set" && s.argv.length === 2 && /^[A-Za-z_][A-Za-z0-9_]*=/.test(s.argv[1]) && !s.dynamic[1]) {
      const eq = s.argv[1].indexOf("=");
      out.push({ kind: "assign", name: s.argv[1].slice(0, eq), value: s.argv[1].slice(eq + 1) });
      continue;
    }
    if (s.dynamic[0]) { out.push(s); continue; }
    const c = carriedBy(s);
    if (!c || c.script !== undefined) { out.push(s); continue; }
    const holdsGit = GIT_WORD.test(s.argv.join(" ")) || (c.text !== undefined && GIT_WORD.test(c.text)) || ENCODED.test(s.argv.join(" "));
    if (c.why) { out.push(holdsGit ? marked(s, c.why) : s); continue; }
    if (c.stdin) { out.push({ ...s, stdin: true }); continue; }
    if (depth >= MAX_DEPTH) { out.push(holdsGit ? marked(s, `it carries commands more than ${MAX_DEPTH} levels deep`) : s); continue; }

    if (c.wrapper) {
      const w = readWrapper(c.wrapper, s.argv, s.dynamic);
      if (w.none) continue;
      if (w.why) { out.push(holdsGit ? marked(s, w.why) : s); continue; }
      const inner = [];
      if (w.cd !== null) inner.push({ kind: "cd", to: w.cd });
      if (w.split !== null) {
        const r = readCommand(`${w.split} ${s.argv.slice(w.at).join(" ")}`, "bash");
        if (r.errors.length) { out.push(holdsGit ? marked(s, r.errors[0]) : s); continue; }
        inner.push(...withEnv(expand(r.steps, depth + 1), { ...s.env, ...w.env }));
      } else {
        const run = stepOf({ ...sub(s, w.at), env: { ...s.env, ...w.env } });
        if (c.wrapper.appended && run.kind === "run") run.appended = true;
        inner.push(...expand([run], depth + 1));
      }
      out.push({ kind: "scope", steps: inner });
      continue;
    }
    if (c.slice) {
      const run = stepOf(sub(s, c.slice[0], c.slice[1] - 1));
      if (run.kind === "run") run.appended = true;
      out.push({ kind: "scope", steps: expand([run], depth + 1) });
      continue;
    }
    const text = c.text ?? s.argv[c.textAt];
    if (c.textAt !== undefined && s.dynamic[c.textAt]) { out.push(holdsGit ? marked(s, `the script ${s.argv[0]} runs is built when the command runs`) : s); continue; }
    const r = readCommand(text, c.shell);
    if (r.errors.length) { out.push(GIT_WORD.test(text) ? marked(s, r.errors[0]) : s); continue; }
    const inner = withEnv(expand(r.steps, depth + 1), s.env);
    if (c.inline) out.push(...inner);
    else out.push({ kind: "scope", steps: inner });
  }
  return out;
}

// ------------------------------------------------------------------------------------------------
// Staging everything (TO-GIT-2)

const BULK = new Set([".", "./", ":/", ":(top)", "..", "*", "./*"]);

function judgeStaging(git, run, folder, repo) {
  if (git.sub === "commit") {
    if (git.opts.has("all") && !git.opts.has("dry-run")) return refuse("TO-GIT-2", "TO-GIT-2: stage files by explicit path. `git commit -a` stages every tracked change before it commits, including work you did not review, such as another session's. Stage with `git add <path>`, then commit.");
    return PASS;
  }
  if (git.sub !== "add" && git.sub !== "stage") return PASS;
  const dry = git.opts.has("dry-run");
  const interactive = git.opts.has("patch") || git.opts.has("interactive") || git.opts.has("edit");
  if (dry || interactive) return PASS;
  if (run.appended) return unreadable(`the paths it stages are added when the command runs, by ${"xargs or find"}`);
  for (let k = 0; k < git.paths.length; k++) {
    if (run.dynamic[git.pathAt[k]]) return unreadable("a path is built when the command runs");
  }
  if (git.opts.has("all")) return refuse("TO-GIT-2", `TO-GIT-2: stage files by explicit path. \`git add -A\` stages every change in the repository, including files nobody reviewed, such as another session's work. ${STAGE_BY_PATH}`);
  if (folder === null) return unreadable("the folder it runs in is not known");
  for (let k = 0; k < git.paths.length; k++) {
    const p = git.paths[k];
    const target = joinPath(folder, p);
    const bulk = BULK.has(p.replace(/\\/g, "/")) || (target !== null && (samePath(target, folder) || (repo !== null && samePath(target, repo))));
    if (bulk) return refuse("TO-GIT-2", `TO-GIT-2: stage files by explicit path. \`git add ${p}\` stages everything under it, including files nobody reviewed. ${STAGE_BY_PATH}`);
  }
  if (git.opts.has("update") && git.paths.length === 0) return refuse("TO-GIT-2", `TO-GIT-2: stage files by explicit path. \`git add -u\` with no path stages every tracked change. ${STAGE_BY_PATH}`);
  return PASS;
}

// ------------------------------------------------------------------------------------------------
// Skipped hooks (TO-GIT-5) and rewritten branches (TO-GIT-4)

const hooksReason = (how) =>
  `TO-GIT-5: this command skips git hooks (${how}), and the hooks run the checks the standard requires, the secret scanner among them. Skip them only when the person asked for it for this one commit. If a hook failed, fix what it reports instead.`;

/** A refspec word built by a substitution that names the current branch. */
const CURRENT = /^git\s+(branch\s+--show-current|rev-parse\s+--abbrev-ref\s+HEAD|symbolic-ref\s+--short\s+HEAD)$/;

async function judgePush(git, run, place, ctx) {
  const P = git.push;
  const o = P.opts;
  if (o.has("dry-run")) return PASS;
  const plainForce = o.has("force");
  const forcing = plainForce || o.has("force-with-lease") || P.refspecs.some((s) => s.startsWith("+"));
  const deleting = o.has("delete") || P.refspecs.some((s) => /^\+?:.+/.test(s));
  const wide = o.has("all") || o.has("branches") || o.has("tags") || P.refspecs.some((s) => s.includes("*") || s === "+:");
  if (o.has("mirror") || o.has("prune") || (forcing && wide)) {
    const how = o.has("mirror") ? "`--mirror`" : o.has("prune") ? "`--prune`" : "a force together with every branch, every tag or a wildcard";
    return refuse("TO-GIT-4", `TO-GIT-4: this push (${how}) can rewrite or delete every branch on the remote, shared ones included. Push the branches you mean, by name.`);
  }
  if (!forcing && !deleting) return PASS;
  if (run.appended) return unreadable("the branches it pushes are added when the command runs", "TO-GIT-4");
  if (place.folder === null) return unreadable("the folder it runs in is not known", "TO-GIT-4");
  const { patterns, note } = await sharedOf(place.repo, ctx.io);
  const moved = ctx.moved.has(pathKey(place.repo));
  const current = moved ? null : await branchOf(place.repo, ctx.io);
  const specs = [];
  for (let k = 0; k < P.refspecs.length; k++) {
    const at = P.refspecAt[k];
    if (run.dynamic[at]) {
      if (CURRENT.test(run.subText?.[at] ?? "")) specs.push({ force: false, del: false, dst: null });
      else return unreadable("a branch it pushes is built when the command runs", "TO-GIT-4");
    } else specs.push(readRefspec(P.refspecs[k]));
  }
  if (!specs.length) specs.push({ force: false, del: false, dst: null });
  for (const spec of specs) {
    const forced = plainForce || spec.force;
    const lease = !forced && o.has("force-with-lease");
    const del = o.has("delete") || spec.del;
    if (!forced && !lease && !del) continue;
    let dst = spec.dst === null ? current : spec.dst.replace(/^heads\//, "");
    if (dst === null) {
      const why = moved ? "the command changes branch before it pushes" : "HEAD is detached, or the branch cannot be read";
      return refuse("TO-GIT-4", `TO-GIT-4: this push rewrites a branch, but which one cannot be known (${why}). Name the branch: \`git push --force-with-lease origin <branch>\`.`);
    }
    if (dst.startsWith("refs/")) continue; // a tag or another ref, not a branch
    if (isShared(dst, patterns)) {
      const what = del ? "delete" : "rewrite";
      return refuse("TO-GIT-4", `TO-GIT-4: \`${dst}\` is a shared branch, and this push would ${what} it on the remote, under work others build on. Push to a new branch and open a pull request instead.`);
    }
    if (forced) return refuse("TO-GIT-4", `TO-GIT-4: a force push without a lease can overwrite commits someone else pushed to \`${dst}\`. Use \`git push --force-with-lease\` instead.${note}`);
  }
  return PASS;
}

/** The git subcommands a guard reads. Any other one passes, wherever it runs. */
const STAGING = new Set(["add", "stage", "commit"]);

async function judgeGit(git, run, place, env, ctx) {
  let best = PASS;
  if (git.sub === "push") {
    const p = parsePush(git.words);
    if (p.unreadable) return unreadable(p.unreadable, "TO-GIT-4");
    const base = run.argv.length - git.words.length;
    git.push = { ...p, refspecAt: p.refspecAt.map((k) => base + k) };
  }
  const skip = skipsHooks(git, env);
  if (skip) best = most(best, ask("TO-GIT-5", hooksReason(skip)));
  if (STAGING.has(git.sub)) {
    if (place.folder === null && git.sub !== "commit") return most(best, unreadable("the folder it runs in is not known"));
    best = most(best, judgeStaging(git, run, place.folder, place.repo));
  }
  if (git.sub === "push") best = most(best, await judgePush(git, run, place, ctx));
  return best;
}

/** After a command runs, whether it moved its repository to another branch, for a later push. */
function noteMoves(run, places, ctx) {
  if (run.unreadable || run.dynamic[0]) return;
  let moves = false;
  if (run.argv[0] === "gh" && run.argv.includes("checkout")) moves = true;
  if (run.argv[0] === "git") {
    const g = parseGit(run.argv);
    if (g.sub === "switch") moves = true;
    if (g.sub === "checkout") moves = !g.words.includes("--");
    if (g.sub === "branch") moves = g.words.some((w) => /^-[a-zA-Z]*[mM]/.test(w) || w === "--move");
    if (g.sub === "rebase") moves = g.words.filter((w) => !w.startsWith("-")).length >= 2;
  }
  if (!moves) return;
  for (const p of places) if (p.repo) ctx.moved.add(pathKey(p.repo));
}

/** Judges one simple command at one place. */
async function judgeRun(run, place, ctx) {
  const acts = place.adoption === "adopted" || (place.adoption === "unknown" && (place.folder !== null || ctx.startAdopted));
  if (!acts) return PASS;
  if (run.unreadable) return unreadable(run.unreadable);
  if (run.dynamic[0]) return GIT_WORD.test(run.argv[0]) ? unreadable("the program's name is built when the command runs") : PASS;
  if (run.stdin) return GIT_WORD.test(ctx.text) ? unreadable(`${run.argv[0]} runs the commands it reads from a pipe`) : PASS;
  if (run.argv[0] !== "git") return PASS;
  const git = parseGit(run.argv);
  if (git.unreadable) return unreadable(git.unreadable);
  const env = { ...ctx.sticky, ...run.env };
  const r = await judgeGit(git, run, place, env, ctx);
  if (r.answer !== "pass" && place.adoption === "unknown") return { ...r, reason: `${r.reason} (AGENTS.md exists here but could not be read.)` };
  return r;
}

/**
 * Judges a shell command. shell is "bash" or "powershell"; start is the session's folder.
 * Returns { answer, rule, reason, startAdopted }, the most restrictive answer across the command.
 * startAdopted is undefined when the command concerns no guard, because nothing was read.
 * carried, when given, keeps the repositories a command creates for the commands after it (the replay).
 */
export async function judgeShell(text, shell, start, rawIo, carried = {}) {
  if (!concerns(text)) return { ...PASS, startAdopted: undefined };
  const io = memoIo(rawIo);
  const startRepo = await repoOf(start, io);
  const startAdoption = await adoptionOf(startRepo, io);
  const startAdopted = startAdoption === "adopted";
  const { steps, errors } = readCommand(text, shell);
  const placed = await placeEach(expand(steps, 0), start, io, carried);
  let best = PASS;
  const keep = (r) => { best = most(best, r); };
  if (errors.length && GIT_WORD.test(text)) {
    const anyAdopted = startAdoption !== "not" || placed.some((p) => (p.places ?? []).some((x) => x.adoption !== "not"));
    if (anyAdopted) keep(unreadable(errors[0]));
  }
  const ctx = { startAdopted, text, io, moved: new Set(), sticky: {} };
  for (const p of placed) {
    if (p.assign) {
      if (/^\$null$/i.test(p.assign.value)) delete ctx.sticky[p.assign.name];
      else if (!p.assign.value.includes("$")) ctx.sticky[p.assign.name] = p.assign.value;
      continue;
    }
    for (const place of p.places) keep(await judgeRun(p.run, place, ctx));
    noteMoves(p.run, p.places, ctx);
  }
  return { ...best, startAdopted };
}
