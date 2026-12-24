// The guards: from a call and its context to refuse, ask or pass, with the rule and the reason.
// Pure: it imports only the reader's own files, and reads files only through the io it is given.
// F1: staging everything (TO-GIT-2) and commands that cannot be read (D-2).
// F2: commands carried by other commands, skipped hooks (TO-GIT-5) and rewritten branches (TO-GIT-4).
// The mod, not this module, turns a first ask into a refusal (D-7, D-8; lib/once.mjs).
// See docs/initiatives/hooks/spec.md and docs/initiatives/hooks/phases/F2-carried-hooks-push/PLAN.md.

import { readCommand, stepOf } from "./shell.mjs";
import { parseGit, parsePush, readRefspec, skipsHooks } from "./git-args.mjs";
import { placeEach, repoOf, adoptionOf, joinPath, samePath, memoIo, pathKey, branchOf, sharedOf, isShared, productionOf, adoptionData } from "./where.mjs";
import { judgeForms, runnerTarget } from "./production.mjs";
import { isCredential, denyGlobs, CREDENTIAL_WORD, hideStyle, globMayBeCredential, MASK_TEXT } from "./secrets.mjs";
import { hasHeader, isFixture } from "./standard.mjs";
import { findBlock, projectStandard } from "./repo.mjs";

// guide: the agent is refused once per conversation with what to do, and then passes (D-11)
const RANK = { pass: 0, guide: 0.5, ask: 1, refuse: 2 };

/** `git` as a word: not inside github, .gitignore, gitleaks or digit. */
export const GIT_WORD = /(^|[^A-Za-z0-9_.-])git(?![A-Za-z0-9_-])/i;
/** PowerShell given an encoded command, whose text holds no readable `git`. */
const ENCODED = /(^|[^A-Za-z0-9_-])(powershell|pwsh)(\.exe)?["']?\s[\s\S]*?[-/](e|ec|en[a-z]*)\s/i;

/**
 * Whether a command may concern a guard. A command that holds no guarded word is decided without
 * reading a file: a quick reject, as the most adopted command guards do (research §4).
 */
export const concerns = (text, programs = []) =>
  GIT_WORD.test(text) || ENCODED.test(text) || mentions(text, programs) || CREDENTIAL_WORD.test(text) || STANDARD_WORD.test(text) || DOT_GLOB.test(text) || FOLDER_CHANGE.test(text);

// A glob over hidden files may name a credential (`cat .e*`); a command that changes a folder may hold the standard.
const DOT_GLOB = /(^|[\s'"=:])\.[\w.-]*[*?]/;
const FOLDER_CHANGE = /(^|[;&|\s(])(rm|rmdir|mv|rsync|remove-item|ri|del|rd|move-item)\s|\bfind\b[^;&|]*-delete/i;

/** The words that may name a file of the standard: a Markdown file, adoption.json, AGENTS.md. */
const STANDARD_WORD = /\.md\b|adoption\.json|\bAGENTS\b/i;

/** Whether a text holds one of the production programs as a word; "*" means any text may. */
export function mentions(text, programs) {
  if (!programs.length) return false;
  if (programs.includes("*")) return true;
  return programs.some((p) => new RegExp(`(^|[^A-Za-z0-9_.-])${p.replace(/[.+?^${}()|[\]\\]/g, "\\$&")}(\\.exe)?(?![A-Za-z0-9_-])`, "i").test(text));
}

const refuse = (rule, reason) => ({ answer: "refuse", rule, reason });
const ask = (rule, reason) => ({ answer: "ask", rule, reason });
const guide = (rule, reason) => ({ answer: "guide", rule, reason });
const PASS = { answer: "pass" };
const most = (a, b) => {
  // an ask names every guard that asked, so the person never approves one thing without seeing the other
  if (a.answer === "ask" && b.answer === "ask" && !a.reason.includes(b.reason)) {
    const rules = [...new Set([...a.rule.split(", "), ...b.rule.split(", ")])].join(", ");
    return { answer: "ask", rule: rules, reason: `${a.reason} Also: ${b.reason}` };
  }
  return RANK[b.answer] > RANK[a.answer] ? b : a;
};

const READABLE = "Write it so it can be read: spell out values instead of variables, and run git directly rather than through another program.";
const unreadable = (why, rule = "TO-GIT-2") =>
  rule === "TO-WRK-6"
    ? ask(rule, `${rule}: this command could not be read (${why}), so team-os cannot tell whether it touches production. Write it with its values spelled out, or tell the person what it may change before it runs.`)
    : ask(rule, `${rule}: this command could not be read (${why}), so team-os cannot tell what git would do. ${READABLE}`);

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
  sudo: { flags: "AbEHKknPSsiVvBN", value: "CghprtTUuD", long: { "preserve-env": 0, login: 0, shell: 0, "non-interactive": 0, stdin: 0, askpass: 0, background: 0, "set-home": 0, "preserve-groups": 0, user: 1, group: 1, prompt: 1, chdir: 1, "close-from": 1, host: 1, role: 1, type: 1, "other-user": 1, "command-timeout": 1 }, cd: ["D", "chdir"], none: ["l", "list", "e", "edit", "h", "help", "V", "version", "K", "v", "validate", "remove-timestamp"], assigns: true },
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
  call: { flags: "", value: "", long: {} },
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
  const reads = [];
  const takes = (name, value) => {
    if (argv[0] === "xargs" && (name === "a" || name === "arg-file")) reads.push(value);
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
      if (!Object.hasOwn(table.long, name)) return { why: `${argv[0]}'s option --${name}` };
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
  return { at: i, env, cd, split, reads };
}

/** The command a run carries: a wrapper's, a shell's script, an evaluator's text; or null. */
function carriedBy(run) {
  const [name, ...args] = run.argv;
  const dyn = run.dynamic.slice(1);
  if (Object.hasOwn(WRAPPERS, name)) return { wrapper: WRAPPERS[name] };
  if (SHELLS.has(name)) {
    // options first: a cluster such as -euo takes one word for each o or O in it
    let script = false;
    let k = 0;
    for (; k < args.length; k++) {
      const a = args[k];
      if (a === "--") { k++; break; }
      if (a === "--version" || a === "--help") return { none: true };
      if (a === "--rcfile" || a === "--init-file") { k++; continue; }
      if (a.startsWith("--")) continue;
      if (/^[-+][A-Za-z]+$/.test(a)) {
        const letters = a.slice(1);
        if (a[0] === "-" && letters.includes("n")) return { none: true }; // -n reads and runs nothing
        if (a[0] === "-" && letters.includes("c")) script = true;
        k += (letters.match(/[oO]/g) || []).length;
        continue;
      }
      break;
    }
    if (script) return k < args.length ? { textAt: k + 1, shell: "bash" } : { why: `${name} -c has no script` };
    if (k < args.length) return { script: k + 1 }; // a script file: accepted risk (spec)
    if (run.input !== undefined) return { text: run.input, shell: "bash" };
    return run.appended ? { none: true } : { stdin: true };
  }
  if (name === "start-process" || name === "saps" || name === "start") {
    return args.length ? { why: `${name} runs a program with arguments team-os does not read` } : null;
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
  ...(run.writes ? { writes: run.writes } : {}),
  ...(run.reads ? { reads: run.reads } : {}),
  ...(run.subText ? { subText: Object.fromEntries(Object.entries(run.subText).filter(([k]) => k >= from && k < to).map(([k, v]) => [k - from, v])) } : {}),
});

const withEnv = (steps, env) =>
  steps.map((s) => (s.kind === "scope" ? { ...s, steps: withEnv(s.steps, env) } : s.kind === "run" ? { ...s, env: { ...env, ...s.env } } : s));

const marked = (run, why) => ({ ...run, unreadable: why });
/** A pipe or a redirection into a shell, which then runs what it reads. */
const INTO_SHELL = /(\|\s*|<\s*\S+\s*)\S*(bash|sh|zsh|dash|ksh|pwsh|powershell)(\.exe)?\b|(bash|sh|zsh|dash|ksh)\b[^|;&\n]*<\s*[^<]/;

/**
 * Applies each variable assignment to the runs after it in the same scope and the scopes inside it,
 * then drops it: what a carried shell sets ends with it, as in a process of its own.
 */
function applyAssigns(steps, env = {}) {
  const out = [];
  let here = { ...env };
  for (const s of steps) {
    if (s.kind === "assign") {
      here = { ...here };
      if (/^\$null$/i.test(s.value)) delete here[s.name];
      else if (!s.value.includes("$")) here[s.name] = s.value;
      continue;
    }
    if (s.kind === "scope") out.push({ ...s, steps: applyAssigns(s.steps, here) });
    else if (s.kind === "run") out.push({ ...s, env: { ...here, ...s.env } });
    else out.push(s);
  }
  return out;
}

/** Expands every carried command into the steps it runs, at most MAX_DEPTH levels deep. */
function expand(steps, depth, watch = (t) => GIT_WORD.test(t)) {
  const out = [];
  for (const s of steps) {
    if (s.kind === "scope") { out.push({ kind: "scope", steps: expand(s.steps, depth, watch) }); continue; }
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
    if (!c || c.script !== undefined || c.none) { out.push(s); continue; }
    const holdsGit = watch(s.argv.join(" ")) || (c.text !== undefined && watch(c.text)) || ENCODED.test(s.argv.join(" "));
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
        inner.push(...withEnv(expand(r.steps, depth + 1, watch), { ...s.env, ...w.env }));
      } else {
        const run = stepOf({ ...sub(s, w.at), env: { ...s.env, ...w.env }, ...(w.reads.length ? { reads: [...(s.reads ?? []), ...w.reads] } : {}) });
        if (!run) continue;
        if (c.wrapper.appended && run.kind === "run") run.appended = true;
        inner.push(...expand([run], depth + 1, watch));
      }
      out.push({ kind: "scope", steps: inner });
      continue;
    }
    if (c.slice) {
      const names = s.argv.flatMap((a, j) => (/^-(i?name|i?path|wholename)$/.test(a) && s.argv[j + 1] !== undefined ? [s.argv[j + 1]] : []));
      const run = stepOf({ ...sub(s, c.slice[0], c.slice[1] - 1), ...(names.length ? { reads: names } : {}) });
      if (!run) continue;
      if (run.kind === "run") run.appended = true;
      out.push({ kind: "scope", steps: expand([run], depth + 1, watch) });
      continue;
    }
    const text = c.text ?? s.argv[c.textAt];
    if (c.textAt !== undefined && s.dynamic[c.textAt]) { out.push(holdsGit ? marked(s, `the script ${s.argv[0]} runs is built when the command runs`) : s); continue; }
    const r = readCommand(text, c.shell);
    if (r.errors.length) { out.push(watch(text) ? marked(s, r.errors[0]) : s); continue; }
    const inner = withEnv(expand(r.steps, depth + 1, watch), s.env);
    if (c.inline) out.push(...inner);
    else out.push({ kind: "scope", steps: inner });
  }
  return out;
}

// ------------------------------------------------------------------------------------------------
// Staging everything (TO-GIT-2)

const BULK = new Set([".", "./", ":/", ":(top)", "..", "*", "./*"]);
// After git's magic prefix is removed, a pathspec that matches every file.
const EVERYTHING = new Set(["", ".", "./", "*", "**", "**/*", "./**", "./**/*"]);
const EXCLUDE = /^:(!|\^|\([^)]*exclude[^)]*\))/;

/** A pathspec that stages the whole tree: everything under the root, or excludes alone. Else null. */
function stagesAll(paths) {
  if (paths.length && paths.every((p) => EXCLUDE.test(p))) return paths[0];
  for (const p of paths) {
    const slash = p.split("\\").join("/");
    const bare = slash.startsWith(":") ? slash.replace(/^:(\([^)]*\)|\/)?/, "") : slash;
    if (slash !== "" && EVERYTHING.has(bare)) return p;
  }
  return null;
}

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
  const whole = stagesAll(git.paths);
  if (whole !== null) return refuse("TO-GIT-2", `TO-GIT-2: stage files by explicit path. \`git add ${whole}\` stages every file in the repository, including files nobody reviewed. ${STAGE_BY_PATH}`);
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
  let hidden = null; // a refspec built at run time: asked only if no other refspec is refused
  for (let k = 0; k < P.refspecs.length; k++) {
    const at = P.refspecAt[k];
    if (run.dynamic[at]) {
      if (CURRENT.test(run.subText?.[at] ?? "")) specs.push({ force: false, del: false, dst: null });
      else hidden = unreadable("a branch it pushes is built when the command runs", "TO-GIT-4");
    } else specs.push(readRefspec(P.refspecs[k]));
  }
  if (!specs.length && hidden) return hidden;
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
  return hidden ?? PASS;
}

// ------------------------------------------------------------------------------------------------
// Production (TO-WRK-6, ADR 0020)

async function judgeProduction(run, place, ctx) {
  // in a folder that cannot be known, the session repository's patterns stand in
  const entries = await productionOf(place.repo ?? (place.folder === null ? ctx.startRepo : null), ctx.io);
  if (!entries.length) return PASS;
  // a program whose name is built at run time is unknown only when the text names a production program
  const nameUnknown = run.dynamic[0] && !ctx.watchOnly(ctx.text);
  const yes = [];
  const maybe = [];
  for (const e of entries) {
    // what a command runs for this guard: itself, a package runner's target, a script's; what xargs adds may be anything
    const best = judgeForms(e.compiled, run.argv, run.dynamic, run.env, run.appended);
    if (best === "yes") yes.push(e.pattern);
    else if (best === "maybe" && !nameUnknown) maybe.push(e.pattern);
  }
  const named = (list) => list.map((p) => `\`${p}\``).join(", ");
  if (yes.length) {
    return ask("TO-WRK-6", `TO-WRK-6: this command touches production, as the company's runbook declares (${named(yes)}). A person authorizes every production action. Tell the person what it changes and how to roll it back.`);
  }
  if (maybe.length) return unreadable(`a word is built when it runs, and it may touch production as ${named(maybe)} declares`, "TO-WRK-6");
  return PASS;
}

// ------------------------------------------------------------------------------------------------
// Credentials (TO-SEC-1), in every folder

// The programs that print a file's content into the conversation.
const SHOWS = new Set(["cat", "type", "head", "tail", "less", "more", "bat", "batcat", "nl", "tac", "strings", "xxd", "od", "hexdump", "base64", "sort", "cut", "awk", "gawk", "sed", "jq", "yq", "get-content", "gc", "grep", "egrep", "fgrep", "rg", "ag", "select-string", "sls", "diff", "cmp", "paste", "fold", "rev", "uniq", "column", "comm", "join", "fmt", "pr", "expand", "unexpand", "openssl"]);
// The programs that print what they are given: a captured credential that reaches them is shown.
const PRINTERS = new Set(["echo", "printf", "print", "cat", "tee", "less", "more", "write-output", "write-host", "echo.exe"]);
const GREPS = new Set(["grep", "egrep", "fgrep", "rg", "ag"]);
// Options of grep and rg whose value is the next word, never a file to show.
const GREP_VALUE = new Set(["-g", "--glob", "--include", "--exclude", "--exclude-dir", "-t", "--type", "-T", "--type-not", "-m", "--max-count", "-A", "-B", "-C", "--context", "-d", "-D"]);

// Their first plain word is a pattern or a program, not a file, unless an option gives it.
const FIRST_IS_CODE = { grep: ["-e", "-f", "--regexp", "--file"], egrep: ["-e", "-f"], fgrep: ["-e", "-f"], rg: ["-e", "-f", "--regexp", "--file"], ag: [], awk: ["-f"], gawk: ["-f"], sed: ["-e", "-f", "--expression", "--file"], jq: ["-f", "--from-file"], yq: [] };

/** The words of a run that name files it reads, as it reads them. */
function filesRead(run) {
  const name = run.argv[0];
  const words = [];
  const code = Object.hasOwn(FIRST_IS_CODE, name) ? FIRST_IS_CODE[name] : undefined;
  let skipFirst = code !== undefined && !run.argv.some((w) => code.includes(w));
  if (name === "select-string" || name === "sls") {
    // Select-String -Pattern X -Path F, or Select-String X F
    const at = run.argv.findIndex((w) => /^-(path|literalpath)$/i.test(w));
    if (at > 0) return run.dynamic[at + 1] ? [] : [run.argv[at + 1]];
    skipFirst = !run.argv.some((w) => /^-pattern$/i.test(w));
  }
  for (let k = 1; k < run.argv.length; k++) {
    const w = run.argv[k];
    if (GREPS.has(name) && GREP_VALUE.has(w)) { k++; continue; }
    // PowerShell's -Path:value names the file in the option itself
    const colon = /^-(path|literalpath|filepath|in|inkey):(.+)$/i.exec(w);
    if (colon) { words.push(colon[2]); continue; }
    if (/^-(in|inkey|key)$/.test(w) && name === "openssl" && run.argv[k + 1] !== undefined) { words.push(run.argv[++k]); continue; }
    if (w.startsWith("-") || w === "") continue;
    if (skipFirst) { skipFirst = false; continue; }
    // a word built at run time keeps its literal name, as in "$HOME/.ssh/id_rsa"; PowerShell lists with commas
    words.push(...w.split(","));
  }
  return [...words, ...(run.reads ?? [])];
}

/** Whether a showing program prints nothing of the file: grep -q, -c, -l; sed -i; the names of cut -f1. */
function printsNothing(run) {
  const name = run.argv[0];
  if (GREPS.has(name)) return run.argv.some((w) => /^-[a-zA-Z]*[qclL][a-zA-Z]*$/.test(w) || /^--(quiet|silent|count|files-with(out)?-match(es)?)$/.test(w));
  if (name === "sed") return run.argv.some((w) => /^-[a-zA-Z]*i/.test(w) || w.startsWith("--in-place"));
  if (name === "cut") return run.argv.some((w) => /^-f1$|^--fields=1$/.test(w)) && !run.argv.includes("--complement");
  return false;
}

const strongerMask = (a, b) => (a === "whole" || b === "whole" ? "whole" : a || b || null);

async function judgeCredentials(run, place, ctx) {
  if (run.dynamic[0]) return PASS;
  const name = run.argv[0];
  let named = [];
  let how = null;
  if (SHOWS.has(name)) {
    // a credential captured into a variable or an argument stays out of the conversation, unless the command prints it
    // a captured credential is shown only when the command it feeds prints, or a later print shows a variable
    if (printsNothing(run) || (run.captured && !PRINTERS.has(run.capturedBy) && !ctx.printsVariable)) return PASS;
    named = filesRead(run);
    how = "show";
  } else if (name === "git") {
    const g = parseGit(run.argv);
    if ((g.sub === "add" || g.sub === "stage") && !g.unreadable) { named = g.paths; how = "stage"; }
    else if (["show", "diff", "log", "blame", "cat-file"].includes(g.sub) && !g.unreadable) {
      // HEAD:.env names the file at a revision
      named = (g.words ?? []).filter((w) => !w.startsWith("-")).flatMap((w) => [w, ...(w.includes(":") ? [w.slice(w.indexOf(":") + 1)] : [])]);
      how = "show";
    }
  }
  // what a redirection reads is shown by whatever prints it later, as mapfile then printf does
  if (how === null && (run.reads ?? []).length && !(run.captured && !PRINTERS.has(run.capturedBy) && !ctx.printsVariable)) { named = run.reads; how = "show"; }
  if (!named.length) return PASS;
  let globs = [];
  if (place.adoption === "adopted") {
    const { data } = await adoptionData(place.repo, ctx.io);
    globs = denyGlobs(data && data.company && data.company.deny);
  }
  for (const raw of named) {
    // an unexpanded glob such as .env* may name a credential: judge it without its stars
    if (how === "show" && globMayBeCredential(raw)) { ctx.mask = strongerMask(ctx.mask, "values"); continue; }
    const w = raw.includes("*") ? raw.split("*").join("") : raw;
    const abs = place.folder !== null && !w.includes("$") ? joinPath(place.folder, w) : null;
    if (!w || !isCredential(w, globs, abs, place.repo)) continue;
    if (how === "show") {
      // D-10: the command runs, and the mod hides the values of what it prints
      ctx.mask = strongerMask(ctx.mask, hideStyle(w));
      continue;
    }
    return refuse("TO-SEC-1", `TO-SEC-1: \`${w}\` holds credentials, and staging it would put them in the repository. Keep it out of git, in .gitignore, and use the secret manager the company declares.`);
  }
  return PASS;
}

// ------------------------------------------------------------------------------------------------
// The standard (ADR 0027), in every folder

const standardReason = (file) =>
  `ADR-0027: \`${file}\` is part of the standard. Before you change it, explain each change to the person, with its final text, and wait for their approval in the chat. Once they approve, make the edits through the amend-standard skill, which records who asked and why: they will go through. If the person did not ask for this change, do not make it.`;

/** The text of the team-os block, or null. */
function blockText(text) {
  const b = findBlock(text);
  if (!b) return null;
  const lines = String(text).replace(/\r\n?/g, "\n").split("\n");
  return lines.slice(b.begin - 1, b.end ?? lines.length).join("\n");
}

/** What makes a path part of the standard there: "header", "project", "adoption", "agents", or null. */
async function standardKind(abs, ctx, cache = new Map()) {
  const key = pathKey(abs);
  if (cache.has(key)) return cache.get(key);
  let kind = null;
  const folder = abs.replace(/[\\/][^\\/]*$/, "");
  let repo = null;
  let adopted = false;
  let isFile = false;
  try {
    repo = await repoOf(folder, ctx.io);
    adopted = repo !== null && (await adoptionOf(repo, ctx.io)) === "adopted";
    isFile = (await ctx.io.kind(abs)) === "file";
  } catch {
    // a path the file system will not stat, such as a URL or an odd name, is not known to be the standard
    cache.set(key, null);
    return null;
  }
  if (isFile && /\.md$/i.test(abs) && !isFixture(abs)) {
    try { if (hasHeader(await ctx.io.read(abs))) kind = "header"; } catch { /* unreadable: not known to be the standard */ }
  }
  if (!kind && adopted) {
    if (samePath(abs, `${repo}/.team-os/adoption.json`)) kind = "adoption";
    else if (samePath(abs, `${repo}/AGENTS.md`)) kind = "agents";
    else {
      const b = findBlock(await ctx.io.read(`${repo}/AGENTS.md`));
      const std = b && projectStandard((b.lines.find((l) => l.label === "Standard") || {}).value);
      if (std && pathKey(abs).startsWith(`${pathKey(joinPath(repo, std))}/`)) kind = "project";
    }
  }
  cache.set(key, kind);
  return kind;
}

// The programs that only read the files they name, for the standard guard (AE20).
const READS_ONLY = new Set(["cat", "head", "tail", "less", "more", "wc", "diff", "cmp", "grep", "egrep", "fgrep", "rg", "ag", "ls", "stat", "file", "bat", "batcat", "nl", "tac", "sort", "uniq", "cut", "column", "xxd", "od", "hexdump", "get-content", "gc", "type", "select-string", "sls", "get-item", "gi", "get-childitem", "gci", "dir", "test-path", "resolve-path", "sha1sum", "sha256sum", "md5sum", "shasum", "echo", "printf", "test", "[", "basename", "dirname", "realpath", "readlink", "code", "glow", "vale", "du", "pre-commit", "mdl", "mkdocs", "markdownlint-cli2", "gh"]);
const GIT_READS = new Set(["diff", "log", "show", "blame", "status", "add", "stage", "commit", "ls-files", "grep", "cat-file"]);
const INLINE = { node: ["-e", "--eval", "-p", "--print"], deno: ["eval"], bun: ["-e", "--eval"], python: ["-c"], python3: ["-c"], py: ["-c"], ruby: ["-e"], perl: ["-e", "-pe", "-pi", "-ne"] };

/** Whether a run only reads the file at word k: a reader, sed or awk or jq without -i, cp's source, git's readers. */
function onlyReads(run, k) {
  // a package runner reads as the program it runs does
  const target = runnerTarget(run.argv, run.dynamic);
  if (target) return onlyReads({ ...run, argv: target.argv, dynamic: target.dynamic }, k - (run.argv.length - target.argv.length));
  const name = run.argv[0];
  if (name === "pandoc") return !outputsOf(run).length || !outputsOf(run).some((o) => o.at === k);
  if (READS_ONLY.has(name)) return true;
  const inPlace = run.argv.some((w) => /^(-i|--in-place)/.test(w) || /^-[a-zA-Z]*i[a-zA-Z]*$/.test(w) && name === "sed");
  if (name === "sed" || name === "jq" || name === "yq") return !inPlace;
  if (name === "awk" || name === "gawk") return !run.argv.includes("inplace");
  if (name === "cp" || name === "copy-item") {
    const plain = run.argv.map((w, j) => [w, j]).filter(([w, j]) => j > 0 && !w.startsWith("-"));
    return plain.length > 1 && plain[plain.length - 1][1] !== k;
  }
  if (name === "git") return GIT_READS.has(parseGit(run.argv).sub);
  if (name === "find") return !run.argv.some((w) => /^-(delete|exec|execdir|ok|okdir|fprint\w*)$/.test(w));
  if (name === "markdownlint" || name === "markdownlint-cli2") return !run.argv.some((w) => w === "--fix");
  if (name === "prettier") return run.argv.some((w) => /^(--check|-c|--list-different|-l)$/.test(w)) && !run.argv.some((w) => /^(--write|-w)$/.test(w));
  return false;
}

/** The files a command writes through an option: --output=X, -o X for the programs whose -o is a file, uniq's second operand. */
function outputsOf(run) {
  const out = [];
  const name = run.argv[0];
  const takesO = new Set(["sort", "curl", "wget", "pandoc", "gcc", "cc", "go", "uniq"]);
  for (let k = 1; k < run.argv.length; k++) {
    const w = run.argv[k];
    const eq = /^--(output|outfile|output-file|output-document)=(.+)$/.exec(w);
    if (eq) { out.push({ word: eq[2], at: k }); continue; }
    if (/^--(output|outfile|output-file|output-document)$/.test(w) && run.argv[k + 1] !== undefined) { out.push({ word: run.argv[k + 1], at: k + 1 }); k++; continue; }
    if (takesO.has(name) && (w === "-o" || (name === "wget" && w === "-O")) && run.argv[k + 1] !== undefined) { out.push({ word: run.argv[k + 1], at: k + 1 }); k++; continue; }
  }
  if (name === "uniq") {
    const plain = run.argv.map((w, j) => [w, j]).filter(([w, j]) => j > 0 && !w.startsWith("-"));
    if (plain.length >= 2) out.push({ word: plain[1][0], at: plain[1][1] });
  }
  return out;
}

// The commands that change what is inside a folder they name.
const FOLDER_CHANGERS = new Set(["rm", "rmdir", "mv", "remove-item", "ri", "del", "rd", "move-item", "find", "rsync", "sed", "perl"]);

async function judgeStandardShell(run, place, ctx) {
  if (place.folder === null || run.dynamic[0]) return PASS;
  const cache = ctx.standardCache;
  // the files a word stands for: itself, the matches of a glob in its folder, or a folder's Markdown files
  const expandWord = async (word) => {
    const list = typeof ctx.io.list === "function" ? ctx.io.list : null;
    const abs = joinPath(place.folder, word);
    if (!abs) return [word];
    try {
      if (/[*?]/.test(word) && list) {
        const at = word.replace(/\\/g, "/").lastIndexOf("/");
        const dir = at < 0 ? "." : word.slice(0, at);
        const re = new RegExp(`^${word.slice(at + 1).split("").map((c) => (c === "*" ? ".*" : c === "?" ? "." : c.replace(/[.+^${}()|[\]\\]/g, "\\$&"))).join("")}$`, "i");
        return (await list(joinPath(place.folder, dir))).filter((e) => re.test(e.name)).map((e) => (at < 0 ? e.name : `${dir}/${e.name}`));
      }
      if (list && FOLDER_CHANGERS.has(run.argv[0]) && (await ctx.io.kind(abs)) === "dir") {
        return (await list(abs)).filter((e) => e.kind === "file" && /\.md$/i.test(e.name)).map((e) => `${word.replace(/[\\/]$/, "")}/${e.name}`);
      }
    } catch {
      return []; // a folder that cannot be listed is not known to hold the standard
    }
    return [word];
  };
  // the project standard's folder, when the place is an adopted repository: a path under it may be the standard
  let std;
  const underProjectStandard = async (abs) => {
    if (std === undefined) {
      std = null;
      if (place.adoption === "adopted" && place.repo) {
        try {
          const b = findBlock(await ctx.io.read(`${place.repo}/AGENTS.md`));
          const p = b && projectStandard((b.lines.find((l) => l.label === "Standard") || {}).value);
          if (p) std = pathKey(joinPath(place.repo, p));
        } catch { std = null; }
      }
    }
    return std !== null && pathKey(abs).startsWith(`${std}/`);
  };
  const asks = async (word) => {
    const abs = joinPath(place.folder, word);
    if (!abs || (!STANDARD_WORD.test(word) && !(await underProjectStandard(abs)))) return null;
    return (await standardKind(abs, ctx, cache)) ? word : null;
  };
  // a redirection, or an option that names an output, into a file of the standard always changes it
  for (const w of [...(run.writes ?? []), ...outputsOf(run).map((o) => o.word)]) if (await asks(w)) return guide("ADR-0027", standardReason(w));
  // a PowerShell .NET call, or code a program reads from a heredoc, may write a path it names
  const code = /\]::/.test(ctx.text) ? ctx.text : Object.hasOwn(INLINE, run.argv[0]) && run.input !== undefined ? run.input : null;
  if (code) for (const m of code.matchAll(/['"`]([^'"`\s]+\.(?:md|json))['"`]/g)) if (await asks(m[1])) return guide("ADR-0027", standardReason(m[1]));
  // --eval=code, -e=code
  for (const w of run.argv) {
    const ev = /^(--eval|--exec|-e|-c)=(.+)$/s.exec(w);
    if (ev && Object.hasOwn(INLINE, run.argv[0])) for (const m of ev[2].matchAll(/['"`]([^'"`\s]+\.(?:md|json))['"`]/g)) if (await asks(m[1])) return guide("ADR-0027", standardReason(m[1]));
  }
  // a path named inside inline code may be written by it
  const flags = Object.hasOwn(INLINE, run.argv[0]) ? INLINE[run.argv[0]] : null;
  if (flags) {
    const at = run.argv.findIndex((w) => flags.includes(w));
    if (at > 0 && run.argv[at + 1] !== undefined) {
      for (const m of run.argv[at + 1].matchAll(/['"`]([^'"`\s]+\.(?:md|json))['"`]/g)) if (await asks(m[1])) return guide("ADR-0027", standardReason(m[1]));
    }
  }
  for (let k = 1; k < run.argv.length; k++) {
    const w = run.argv[k];
    if (run.dynamic[k] || w === "") continue;
    // PowerShell's -Path:value
    const colon = /^-(path|literalpath|filepath|destination):(.+)$/i.exec(w);
    const word = colon ? colon[2] : w;
    if (!colon && w.startsWith("-")) continue;
    // a reader is known before any file is read
    if (onlyReads(run, k)) continue;
    // a glob, or a folder a changer names, stands for the files in it
    for (const one of await expandWord(word)) if (await asks(one)) return guide("ADR-0027", standardReason(one));
  }
  return PASS;
}

/**
 * The Read and Grep tools on a credential file, in any folder (D-10): { mask } is how the mod hides what
 * they return, "values" or "whole", or null when the path is not a credential.
 */
export async function judgeRead(tool, input, start, rawIo) {
  const io = memoIo(rawIo);
  const named = [];
  if (tool === "Read" && input && typeof input.file_path === "string") named.push(input.file_path);
  if (tool === "Grep" && input) {
    if (typeof input.path === "string") named.push(input.path);
    if (typeof input.glob === "string") named.push(input.glob.split("*").join(""));
  }
  let mask = null;
  for (const n of named) {
    const abs = joinPath(start ?? "/", n);
    let globs = [];
    let repo = null;
    try {
      repo = await repoOf(abs.replace(/[\\/][^\\/]*$/, ""), io);
      if (repo && (await adoptionOf(repo, io)) === "adopted") {
        const { data } = await adoptionData(repo, io);
        globs = denyGlobs(data && data.company && data.company.deny);
      }
    } catch {
      globs = []; // the core's names still apply
    }
    if (isCredential(n, globs, abs, repo)) mask = strongerMask(mask, hideStyle(n));
  }
  // a search over a folder may still print lines of a credential file: those lines are hidden
  if (tool === "Grep" && !mask) mask = "lines";
  return { mask };
}

/**
 * Judges an edit by the Edit, Write, MultiEdit or NotebookEdit tool, in any folder (AE17, AE18, AE36).
 * Returns { answer, rule, reason, adopted }: adopted says whether the file's repository adopted team-os.
 */
export async function judgeEdit(tool, input, start, rawIo) {
  const io = memoIo(rawIo);
  const ctx = { io };
  const target = input && (typeof input.file_path === "string" ? input.file_path : typeof input.notebook_path === "string" ? input.notebook_path : null);
  if (!target) return { ...PASS, adopted: false };
  const abs = joinPath(start ?? "/", target);
  const repo = await repoOf(abs.replace(/[\\/][^\\/]*$/, ""), io);
  const adopted = repo !== null && (await adoptionOf(repo, io)) === "adopted";
  let current = "";
  try {
    if ((await io.kind(abs)) === "file") current = await io.read(abs);
  } catch {
    current = ""; // a file that cannot be read is judged by what the edit writes
  }
  // the file as it would be after the edit
  let after = current;
  if (tool === "Write") after = String(input.content ?? "");
  else if (tool === "Edit") after = input.replace_all ? current.split(String(input.old_string ?? "")).join(String(input.new_string ?? "")) : current.replace(String(input.old_string ?? ""), () => String(input.new_string ?? ""));
  else if (tool === "MultiEdit") for (const e of Array.isArray(input.edits) ? input.edits : []) after = e && e.replace_all ? after.split(String(e.old_string ?? "")).join(String(e.new_string ?? "")) : after.replace(String((e && e.old_string) ?? ""), () => String((e && e.new_string) ?? ""));
  else if (tool === "NotebookEdit") after = current + String(input.new_source ?? "");
  // the mask of a credential written back into a file would replace the real value (D-10)
  const written = tool === "Write" ? input.content : tool === "Edit" ? input.new_string : tool === "NotebookEdit" ? input.new_source : null;
  if (typeof written === "string" && MASK_TEXT.test(written)) {
    return { ...refuse("TO-SEC-1", "TO-SEC-1: the text `•••• (N characters)` is how team-os hides a credential's value, not the value itself. Writing it would replace the real value. Ask the person to set the value."), adopted };
  }
  const why = guide("ADR-0027", standardReason(target));
  if (!isFixture(abs) && (hasHeader(current) || hasHeader(after))) return { ...why, adopted };
  if (adopted) {
    const kind = await standardKind(abs, ctx);
    if (kind === "project" || kind === "adoption") return { ...why, adopted };
    if (kind === "agents" && blockText(current) !== blockText(after)) return { ...why, adopted };
  }
  return { ...PASS, adopted };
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

// The options of git rebase whose value is the next word, so it is not counted as a branch.
const REBASE_VALUE = new Set(["-X", "-x", "-s", "--strategy", "--strategy-option", "--onto", "--exec", "-C", "--whitespace", "--empty"]);

const operands = (words, takes) => {
  const out = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (w === "--") break;
    if (takes.has(w)) { i++; continue; }
    if (!w.startsWith("-")) out.push(w);
  }
  return out;
};

/** After a command runs, whether it moved its repository to another branch, for a later push. */
async function noteMoves(run, places, ctx) {
  if (run.unreadable || run.dynamic[0]) return;
  let moves = false;
  let checkout = null;
  if (run.argv[0] === "gh" && run.argv.includes("checkout")) moves = true;
  if (run.argv[0] === "git") {
    const g = parseGit(run.argv);
    if (g.sub === "switch") moves = true;
    if (g.sub === "checkout") {
      if (g.words.includes("--")) moves = false;
      else if (g.words.some((w) => /^-[a-zA-Z]*[bB]$|^--orphan$|^--detach$/.test(w))) moves = true;
      else checkout = operands(g.words, new Set());
    }
    if (g.sub === "branch") moves = g.words.some((w) => /^-[a-zA-Z]*[mM]/.test(w) || w === "--move");
    if (g.sub === "rebase") moves = operands(g.words, REBASE_VALUE).length + (g.words.includes("--onto") ? 1 : 0) >= 2;
    if (g.sub === "stash") moves = g.words[0] === "branch";
  }
  for (const p of places) {
    if (!p.repo) continue;
    let here = moves;
    if (checkout) {
      // a checkout of paths restores files; a checkout of one branch moves
      here = checkout.length === 1 && checkout[0] !== "." && p.folder !== null && (await ctx.io.kind(joinPath(p.folder, checkout[0]))) === null;
    }
    if (here) ctx.moved.add(pathKey(p.repo));
  }
}

/** Judges one simple command at one place. */
async function judgeRun(run, place, ctx) {
  // credentials and the standard are guarded in every folder (D-3, D-4, ADR 0031)
  const everywhere = run.unreadable ? PASS : most(await judgeCredentials(run, place, ctx), await judgeStandardShell(run, place, ctx));
  const acts = place.adoption === "adopted" || (place.adoption === "unknown" && (place.folder !== null || ctx.startAdopted));
  if (!acts) return everywhere;
  return most(everywhere, await judgeAdopted(run, place, ctx));
}

/** The guards that act only in adopted repositories. */
async function judgeAdopted(run, place, ctx) {
  if (run.unreadable) return unreadable(run.unreadable, GIT_WORD.test(run.argv.join(" ")) || !ctx.watchOnly(run.argv.join(" ")) ? "TO-GIT-2" : "TO-WRK-6");
  const prod = await judgeProduction(run, place, ctx);
  if (run.dynamic[0]) return most(prod, GIT_WORD.test(run.argv[0]) ? unreadable("the program's name is built when the command runs") : PASS);
  if (run.stdin) return most(prod, (GIT_WORD.test(ctx.text) || ctx.watchOnly(ctx.text)) && INTO_SHELL.test(ctx.text) ? unreadable(`${run.argv[0]} runs the commands it reads from a pipe`, GIT_WORD.test(ctx.text) ? "TO-GIT-2" : "TO-WRK-6") : PASS);
  if (run.argv[0] !== "git") return prod;
  const git = parseGit(run.argv);
  if (git.unreadable) return most(prod, unreadable(git.unreadable));
  const env = run.env;
  const r = most(prod, await judgeGit(git, run, place, env, ctx));
  if (r.answer !== "pass" && place.adoption === "unknown") return { ...r, reason: `${r.reason} (AGENTS.md exists here but could not be read.)` };
  return r;
}

/**
 * Judges a shell command. shell is "bash" or "powershell"; start is the session's folder.
 * Returns { answer, rule, reason, startAdopted }, the most restrictive answer across the command.
 * startAdopted is undefined when the command concerns no guard, because nothing was read.
 * carried, when given, keeps the repositories a command creates for the commands after it (the replay).
 * programs are the production programs of the session's repository, which the quick reject and the
 * unreadable cases watch; readAll skips the quick reject.
 */
export async function judgeShell(text, shell, start, rawIo, carried = {}, programs = [], { readAll = false, words = [] } = {}) {
  // readAll: the command changes folder, so the session's programs may not be the ones that matter;
  // words: the literal pieces of the company's deny patterns, which may name its own credentials
  const lower = String(text).toLowerCase();
  if (!readAll && !concerns(text, programs) && !words.some((w) => lower.includes(w))) return { ...PASS, startAdopted: undefined, mask: null };
  const watchOnly = (t) => mentions(t, programs);
  const watch = (t) => GIT_WORD.test(t) || watchOnly(t);
  const io = memoIo(rawIo);
  const startRepo = await repoOf(start, io);
  const startAdoption = await adoptionOf(startRepo, io);
  const startAdopted = startAdoption === "adopted";
  const { steps, errors } = readCommand(text, shell);
  const placed = await placeEach(applyAssigns(expand(steps, 0, watch)), start, io, carried);
  let best = PASS;
  const keep = (r) => { best = most(best, r); };
  if (errors.length && watch(text)) {
    const anyAdopted = startAdoption !== "not" || placed.some((p) => (p.places ?? []).some((x) => x.adoption !== "not"));
    if (anyAdopted) keep(unreadable(errors[0], GIT_WORD.test(text) ? "TO-GIT-2" : "TO-WRK-6"));
  }
  // whether a later print shows a variable, which may hold a captured credential
  const printsVariable = placed.some((p) => p.run && PRINTERS.has(p.run.argv[0]) && p.run.dynamic.slice(1).some(Boolean));
  const ctx = { startAdopted, startRepo, text, io, moved: new Set(), watchOnly, standardCache: new Map(), printsVariable };
  for (const p of placed) {
    if (p.assign) continue;
    for (const place of p.places) keep(await judgeRun(p.run, place, ctx));
    await noteMoves(p.run, p.places, ctx);
  }
  return { ...best, startAdopted, mask: best.answer === "refuse" ? null : (ctx.mask ?? null) };
}
