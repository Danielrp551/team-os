// Production patterns (F3): a runbook item, Claude Code's Bash(…) shape, and matching a command.
// Pure: it imports only the reader's own files.
// See docs/initiatives/hooks/phases/F3-production/PLAN.md.

import { readCommand, programName } from "./shell.mjs";

// A word built at run time that sits under a * of the pattern matches whatever its value.
const SENTINEL = "\u0001";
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

const escape = (s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
const glob = (s) => s.split("*").map(escape).join("[\\s\\S]*");

/**
 * Compiles a pattern into { wide, program, env, tokens, shell }, following Claude Code's rules:
 * - `*` matches any text, spaces included;
 * - a trailing ` *` or `:*` also matches the command alone, at a word boundary;
 * - quotes are removed, as the shell removes them from the command;
 * - assignments before the program (`AWS_PROFILE=prod aws *`) match the command's environment.
 * Both Bash(…) and PowerShell(…) apply to both shells; the program is compared without path, .exe or case.
 */
export function compile(pattern) {
  const m = SHAPE.exec(pattern);
  const shell = m && m[1] === "PowerShell" ? "powershell" : "bash";
  let body = (m ? m[2] : pattern).trim().replace(/["']/g, "");
  let tail = false;
  if (body.endsWith(":*")) { tail = true; body = body.slice(0, -2).trimEnd(); }
  else if (body.endsWith(" *")) { tail = true; body = body.slice(0, -2).trimEnd(); }
  const words = body.split(/\s+/).filter(Boolean);
  const env = [];
  while (words.length > 1 && ASSIGN.test(words[0]) && !words[0].startsWith("*")) {
    const [, name, value] = ASSIGN.exec(words.shift());
    env.push({ name, value: new RegExp(`^${glob(value)}$`, "i") });
  }
  const first = words[0] ?? "";
  const program = first.includes("*") ? "*" : programName(first);
  const head = program === "*" ? first : program;
  const rest = words.slice(1).join(" ");
  const source = `${glob(head)}${rest ? ` ${glob(rest)}` : ""}${tail ? "(?: [\\s\\S]*)?" : ""}`;
  const tokens = [...new Set(words.map((w) => w.split("*").join("")).filter(Boolean))].slice(0, 20);
  return { wide: new RegExp(`^${source}$`, "i"), program, env, tokens, shell };
}

/**
 * Whether a command matches a compiled pattern: "yes", "no", or "maybe" when a word built at run time
 * could make it match. env is the command's environment, its assignments and exports.
 */
export function matchesRun(compiled, argv, dynamic = [], env = {}) {
  if (!argv.length) return "no";
  for (const e of compiled.env) if (env[e.name] === undefined || !e.value.test(env[e.name])) return "no";
  const words = argv.map((w, k) => (k === 0 && !dynamic[0] ? programName(w) : w));
  if (!dynamic.some(Boolean)) return compiled.wide.test(words.join(" ")) ? "yes" : "no";
  if (compiled.wide.test(words.map((w, k) => (dynamic[k] ? SENTINEL : w)).join(" "))) return "yes";
  // otherwise try each word of the pattern as the value of each word built at run time
  const holes = dynamic.map((d, k) => (d ? k : -1)).filter((k) => k >= 0);
  if (holes.length > 3) return "maybe";
  const values = ["", ...compiled.tokens];
  const tryAt = (h, current) => {
    if (h === holes.length) return compiled.wide.test(current.filter((w, k) => !(holes.includes(k) && w === "")).join(" "));
    return values.some((v) => tryAt(h + 1, current.map((w, k) => (k === holes[h] ? v : w))));
  };
  return tryAt(0, words) ? "maybe" : "no";
}

/** The problems with an item's two examples, each read in its pattern's shell. Empty when they are right. */
export function checkExamples(item) {
  const out = [];
  const compiled = compile(item.pattern);
  const answer = (text) => {
    const run = readCommand(text, compiled.shell).steps.find((s) => s.kind === "run");
    return run ? matchesRun(compiled, run.argv, run.dynamic, run.env) : "no";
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
    if (run && programName(run.argv[0] ?? "") !== compiled.program) out.push(`the not example \`${item.notMatches}\` runs another program, so it shows nothing about how narrow the pattern is`);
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

// Package runners that run the program named after their own options, as npx acmectl … does.
const RUNNERS = { npx: 0, bunx: 0, pnpx: 0, pnpm: ["dlx", "exec"], yarn: ["dlx", "exec"], bun: ["x"], npm: ["exec"] };

/** The command a package runner runs, as { argv, dynamic }, or null when it is not one. */
export function runnerTarget(argv, dynamic) {
  const name = argv[0];
  if (!Object.hasOwn(RUNNERS, name) || dynamic[0]) return null;
  let i = 1;
  const subs = RUNNERS[name];
  if (Array.isArray(subs)) {
    if (!subs.includes(argv[1])) return null;
    i = 2;
  }
  for (; i < argv.length; i++) {
    const w = argv[i];
    if (w === "--") { i++; break; }
    if (w === "-p" || w === "--package" || w === "-c" || w === "--call") { i++; continue; }
    if (!w.startsWith("-")) break;
  }
  return i < argv.length ? { argv: argv.slice(i), dynamic: dynamic.slice(i) } : null;
}
