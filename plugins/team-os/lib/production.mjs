// Production patterns (F3): a runbook item, Claude Code's Bash(…) shape, and matching a command.
// Pure: it imports only the reader's own files. Matching is linear in the command's length: a glob of
// literal pieces between * is matched with indexOf, never with a backtracking regular expression.
// See docs/initiatives/hooks/phases/F3-production/PLAN.md.

import { readCommand, programName } from "./shell.mjs";

/** What the reader writes for a value built at run time, and what stands for a word built at run time. */
export const RUNTIME = "\u0001";
const SHAPE = /^(Bash|PowerShell)\((.*)\)$/s;
const ASSIGN = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/s;

/**
 * Reads one runbook list item:
 *   - `Bash(acmectl deploy * --env prod*)` · matches `acmectl deploy api --env prod` · not `acmectl deploy api --env staging`
 * Returns { pattern, matches, notMatches }, or { error } naming what is missing.
 */
export function parseItem(line) {
  const code = [...String(line).matchAll(/`([^`]*)`/g)].map((m) => m[1]);
  const pattern = code[0];
  if (pattern === undefined || !SHAPE.test(pattern)) return { error: "the item does not start with a pattern in Claude Code's shape, such as `Bash(acmectl deploy * --env prod*)`" };
  if (SHAPE.exec(pattern)[2].trim() === "") return { error: "the pattern is empty" };
  const after = (word) => {
    const m = new RegExp(`\\b${word}\\s+\`([^\`]*)\``).exec(line);
    return m ? m[1] : undefined;
  };
  const matches = after("matches");
  const notMatches = after("not");
  if (matches === undefined) return { error: "the item has no `matches` example, a command the pattern must match" };
  if (notMatches === undefined) return { error: "the item has no `not` example, a command the pattern must not match" };
  return { pattern, matches, notMatches };
}

/** Whether a glob of literal pieces between * matches the whole text. Linear: one pass with indexOf. */
function globMatch(pieces, text) {
  if (pieces.length === 1) return text === pieces[0];
  const first = pieces[0];
  const last = pieces[pieces.length - 1];
  if (text.length < first.length + last.length || !text.startsWith(first) || !text.endsWith(last)) return false;
  let at = first.length;
  const end = text.length - last.length;
  for (let k = 1; k < pieces.length - 1; k++) {
    const found = text.indexOf(pieces[k], at);
    if (found < 0 || found + pieces[k].length > end) return false;
    at = found + pieces[k].length;
  }
  return true;
}

/**
 * Compiles a pattern, following Claude Code's rules:
 * - `*` matches any text, spaces included;
 * - `:*` at the end, or a trailing ` *` when it is the only wildcard, also matches the command alone;
 * - quotes are removed, as the shell removes them from the command;
 * - assignments before the program (`AWS_PROFILE=prod aws *`) match the command's environment;
 * - the program is compared without path, .exe or case; the rest keeps its case, except in PowerShell.
 * Both Bash(…) and PowerShell(…) apply to both shells.
 */
export function compile(pattern) {
  const m = SHAPE.exec(pattern);
  const shell = m && m[1] === "PowerShell" ? "powershell" : "bash";
  const fold = shell === "powershell";
  let body = (m ? m[2] : pattern).trim().replace(/["']/g, "");
  let tail = false;
  if (body.endsWith(":*")) { tail = true; body = body.slice(0, -2).trimEnd(); }
  else if (body.endsWith(" *") && !body.slice(0, -2).includes("*")) { tail = true; body = body.slice(0, -2).trimEnd(); }
  const words = body.split(/\s+/).filter(Boolean);
  const env = [];
  while (words.length > 1 && ASSIGN.test(words[0]) && !words[0].startsWith("*")) {
    const [, name, value] = ASSIGN.exec(words.shift());
    env.push({ name, pieces: value.split("*") });
  }
  const first = words[0] ?? "";
  const program = first.includes("*") ? "*" : programName(first);
  const rest = words.slice(1).map((w) => (fold ? w.toLowerCase() : w));
  const base = [program === "*" ? first : program, ...rest].join(" ");
  const globs = [base.split("*")];
  if (tail) globs.push(`${base} *`.split("*"));
  // the literal text before the first wildcard: a command whose written words differ there never matches
  const star = base.indexOf("*");
  const lead = star < 0 ? base : base.slice(0, star);
  const tokens = [...new Set(words.map((w) => w.split("*").join("")).filter(Boolean))].slice(0, 20);
  return { globs, tail, base, program, env, lead, tokens, shell, fold };
}

const test = (compiled, text) => compiled.globs.some((g) => globMatch(g, text));

/** The command's words as a pattern compares them: the program by name, PowerShell without case. */
function wordsOf(compiled, argv, dynamic) {
  return argv.map((w, k) => (k === 0 && !dynamic[0] ? programName(w) : compiled.fold ? w.toLowerCase() : w));
}

/** Whether the command's written words, up to the first one built at run time, already rule the pattern out. */
function ruledOut(compiled, words, dynamic, open = false) {
  const upTo = dynamic.findIndex(Boolean);
  const written = (upTo < 0 ? words : words.slice(0, upTo)).join(" ");
  const lead = compiled.lead;
  // open: words may follow the written ones, as xargs adds them
  return !(written.startsWith(lead) || ((upTo >= 0 || open) && lead.startsWith(written)));
}

/** The environment's answer: "no" when an assignment the pattern needs is absent or other, "maybe" when built at run time. */
function envAnswer(compiled, env) {
  let out = "yes";
  for (const e of compiled.env) {
    const v = env[e.name];
    if (v === undefined) return "no";
    if (v.includes(RUNTIME)) out = "maybe";
    else if (!globMatch(e.pieces, v)) return "no";
  }
  return out;
}

/**
 * Whether a command matches a compiled pattern: "yes", "no", or "maybe" when a word or a value built at
 * run time could make it match. env is the command's environment, its assignments and exports.
 */
export function matchesRun(compiled, argv, dynamic = [], env = {}) {
  if (!argv.length) return "no";
  const fromEnv = envAnswer(compiled, env);
  if (fromEnv === "no") return "no";
  const words = wordsOf(compiled, argv, dynamic);
  if (ruledOut(compiled, words, dynamic)) return "no";
  const withEnv = (r) => (r === "yes" && fromEnv === "maybe" ? "maybe" : r);
  if (!dynamic.some(Boolean)) return withEnv(test(compiled, words.join(" ")) ? "yes" : "no");
  // a word under a * of the pattern matches whatever its value: the marker stands for any of them
  if (test(compiled, words.map((w, k) => (dynamic[k] ? RUNTIME : w)).join(" "))) return withEnv("yes");
  // otherwise try each word of the pattern as the value of each word built at run time
  const holes = dynamic.map((d, k) => (d ? k : -1)).filter((k) => k >= 0);
  if (holes.length > 3) return "maybe";
  const values = ["", ...compiled.tokens];
  const tryAt = (h, current) => {
    if (h === holes.length) return test(compiled, current.filter((w, k) => !(holes.includes(k) && w === "")).join(" "));
    return values.some((v) => tryAt(h + 1, current.map((w, k) => (k === holes[h] ? v : w))));
  };
  return tryAt(0, words) ? "maybe" : "no";
}

/** For xargs and find -exec, which add words at run time: "no" when the written words already rule it out. */
export function matchesAppended(compiled, argv, dynamic = [], env = {}) {
  const r = matchesRun(compiled, argv, dynamic, env);
  if (r !== "no") return r;
  if (envAnswer(compiled, env) === "no" || ruledOut(compiled, wordsOf(compiled, argv, dynamic), dynamic, true)) return "no";
  return "maybe";
}

// Package runners that run the program named after their own options, as npx acmectl … does.
const RUNNERS = { npx: 0, bunx: 0, pnpx: 0, pnpm: ["dlx", "exec"], yarn: ["dlx", "exec"], bun: ["x"], npm: ["exec"] };
const RUNNER_VALUE = new Set(["--filter", "-F", "-C", "--dir", "--workspace", "-w", "--package", "-p", "--call", "-c"]);
const SHELLS = new Set(["bash", "sh", "zsh", "dash", "ksh"]);

/** A package name as the program it runs: without an @version. */
const unversioned = (w) => w.replace(/^((?:@[^/@]+\/)?[^@]+)@.*$/, "$1");

/** The command a package runner runs, as { argv, dynamic }, or null when it is not one. */
export function runnerTarget(argv, dynamic) {
  const name = argv[0];
  if (!Object.hasOwn(RUNNERS, name) || dynamic[0]) return null;
  let i = 1;
  const subs = RUNNERS[name];
  if (Array.isArray(subs)) {
    for (; i < argv.length && argv[i].startsWith("-"); i++) if (RUNNER_VALUE.has(argv[i])) i++;
    if (!subs.includes(argv[i])) return null;
    i++;
  }
  for (; i < argv.length; i++) {
    const w = argv[i];
    if (w === "--") { i++; break; }
    if (RUNNER_VALUE.has(w)) { i++; continue; }
    if (!w.startsWith("-")) break;
  }
  if (i >= argv.length) return null;
  return { argv: [unversioned(argv[i]), ...argv.slice(i + 1)], dynamic: dynamic.slice(i) };
}

/** The script a shell runs from a file, with its arguments, or null: `bash -x ./deploy.sh prod`, `pwsh -File x.ps1`. */
function scriptOf(argv, dynamic) {
  const name = argv[0];
  if (name === "source" || name === ".") return argv.length > 1 ? { argv: argv.slice(1), dynamic: dynamic.slice(1) } : null;
  if (SHELLS.has(name)) {
    for (let k = 1; k < argv.length; k++) {
      const a = argv[k];
      if (a === "--") return k + 1 < argv.length ? { argv: argv.slice(k + 1), dynamic: dynamic.slice(k + 1) } : null;
      if (a === "--rcfile" || a === "--init-file") { k++; continue; }
      if (a.startsWith("--")) continue;
      if (/^[-+][A-Za-z]+$/.test(a)) {
        if (a[0] === "-" && /[cn]/.test(a.slice(1))) return null;
        k += (a.slice(1).match(/[oO]/g) || []).length;
        continue;
      }
      return { argv: argv.slice(k), dynamic: dynamic.slice(k) };
    }
    return null;
  }
  if (name === "pwsh" || name === "powershell") {
    const k = argv.findIndex((a) => /^[-/](f|fi\w*)$/i.test(a));
    return k > 0 && k + 1 < argv.length ? { argv: argv.slice(k + 1), dynamic: dynamic.slice(k + 1) } : null;
  }
  return null;
}

/** Every form a command runs for the production guard: itself, a package runner's target, a script's. */
export function formsOf(argv, dynamic) {
  const out = [{ argv, dynamic }];
  const r = runnerTarget(argv, dynamic);
  if (r) out.push(r);
  const s = scriptOf(argv, dynamic);
  if (s) out.push(s);
  return out;
}

/** The best answer over a command's forms: "yes" before "maybe" before "no". */
export function judgeForms(compiled, argv, dynamic, env, appended = false) {
  let best = "no";
  for (const f of formsOf(argv, dynamic)) {
    const r = appended ? matchesAppended(compiled, f.argv, f.dynamic, env) : matchesRun(compiled, f.argv, f.dynamic, env);
    if (r === "yes") return "yes";
    if (r === "maybe") best = "maybe";
  }
  return best;
}

/** The problems with an item's two examples, each read in its pattern's shell as the guard reads it. Empty when right. */
export function checkExamples(item) {
  const out = [];
  const compiled = compile(item.pattern);
  const answer = (text) => {
    const run = readCommand(text, compiled.shell).steps.find((s) => s.kind === "run");
    return run ? judgeForms(compiled, run.argv, run.dynamic, run.env) : "no";
  };
  if (answer(item.matches) !== "yes") out.push(`the pattern ${item.pattern} does not match its example \`${item.matches}\``);
  if (answer(item.notMatches) !== "no") out.push(`the pattern ${item.pattern} matches \`${item.notMatches}\`, which it must not`);
  return out;
}

/**
 * Everything wrong with one runbook item, for the validator: its shape, its examples, a wildcard program,
 * and a "not" example of another program, which proves nothing. Empty when the item is right.
 */
export function productionProblems(line) {
  const item = parseItem(line);
  if (item.error) return [item.error];
  return entryProblems(item);
}

/** The same checks on an entry of adoption.json's company.production. */
export function entryProblems(item) {
  if (!item || typeof item !== "object" || typeof item.pattern !== "string" || typeof item.matches !== "string" || typeof item.notMatches !== "string") {
    return ["an entry must hold a pattern, a matches example and a notMatches example, as text"];
  }
  if (!SHAPE.test(item.pattern) || SHAPE.exec(item.pattern)[2].trim() === "") return [`the pattern ${item.pattern} is not in Claude Code's shape, such as Bash(acmectl deploy * --env prod*)`];
  const out = [...checkExamples(item)];
  const compiled = compile(item.pattern);
  if (compiled.program === "*") {
    out.push(`the pattern ${item.pattern} starts with a *, so it also matches its words written as data, such as a commit message: name the program`);
  } else {
    const run = readCommand(item.notMatches, compiled.shell).steps.find((s) => s.kind === "run");
    const programs = run ? formsOf(run.argv, run.dynamic).map((f) => programName(f.argv[0] ?? "")) : [];
    if (run && !programs.includes(compiled.program)) out.push(`the not example \`${item.notMatches}\` runs another program, so it shows nothing about how narrow the pattern is`);
  }
  return out;
}

/** The program names of the patterns, for the quick reject: "*" when one pattern's program is a wildcard. */
export function programsOf(patterns) {
  const out = [];
  for (const p of patterns) {
    const { program } = compile(p);
    if (!out.includes(program)) out.push(program);
  }
  return out.includes("*") ? ["*"] : out;
}
