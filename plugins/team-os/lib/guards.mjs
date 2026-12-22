// The guards: from a call and its context to refuse, ask or pass, with the rule and the reason.
// Pure: it imports only the reader's own files, and reads files only through the io it is given.
// F1 holds staging everything (TO-GIT-2) and commands that cannot be read (D-2).
// See docs/initiatives/hooks/spec.md and docs/initiatives/hooks/phases/F1-skeleton/PLAN.md.

import { readCommand } from "./shell.mjs";
import { parseGit } from "./git-args.mjs";
import { placeEach, repoOf, adoptionOf, joinPath, samePath, memoIo } from "./where.mjs";

const RANK = { pass: 0, ask: 1, refuse: 2 };

/** `git` as a word: not inside github, .gitignore, gitleaks or digit. */
export const GIT_WORD = /(^|[^A-Za-z0-9_.-])git(?![A-Za-z0-9_-])/i;

/**
 * Whether a command may concern a guard of this phase. A command that holds no guarded word is decided
 * without reading a file: a quick reject, as the most adopted command guards do (research §4).
 */
export const concerns = (text) => GIT_WORD.test(text);

const SHELLS = new Set(["bash", "sh", "zsh", "dash", "ksh"]);
const PWSH = new Set(["powershell", "pwsh"]);
const EVALUATORS = new Set(["eval", "invoke-expression", "iex"]);
// Programs that run the command after them. F1 does not read past them yet (F2 does): one that runs git asks.
const WRAPPERS = new Set(["env", "sudo", "doas", "command", "builtin", "exec", "nice", "nohup", "timeout", "stdbuf", "ionice", "chrt", "taskset", "start-process", "saps"]);
const STDIN = Symbol("stdin");

/** The git subcommands a guard of this phase reads; any other one passes, wherever it runs. */
const GUARDED_SUBS = new Set(["add", "stage", "commit"]);

const BULK = new Set([".", "./", ":/", ":(top)", "..", "*", "./*"]);

const refuse = (rule, reason) => ({ answer: "refuse", rule, reason });
const ask = (rule, reason) => ({ answer: "ask", rule, reason });
const PASS = { answer: "pass" };

const unreadable = (why) =>
  ask("TO-GIT-2", `TO-GIT-2: this command could not be read (${why}), so team-os cannot tell whether it stages every change. Approve it only if you know what it runs.`);

const STAGE_BY_PATH = "Name each file you changed: `git add <path>`.";

/** A string another program runs, when F1 does not read it. Returns its text, or null. */
function carriedText(run) {
  const [name, ...args] = run.argv;
  if (SHELLS.has(name)) {
    const c = args.findIndex((a) => /^-[a-z]*c[a-z]*$/.test(a));
    if (c >= 0) return args.slice(c + 1).join(" ");
    if (run.input !== undefined) return run.input;
    // no script given: the shell reads its commands from a pipe
    return args.some((a) => !a.startsWith("-")) ? null : STDIN;
  }
  if (PWSH.has(name)) {
    const c = args.findIndex((a) => /^-(c|command|e|ec|encodedcommand|f|file)$/i.test(a));
    if (c < 0) return run.input ?? null;
    if (/^-(e|ec|encodedcommand)$/i.test(args[c])) return "git (encoded)";
    return args.slice(c + 1).join(" ");
  }
  if (name === "cmd") {
    const c = args.findIndex((a) => /^\/[ck]$/i.test(a));
    return c >= 0 ? args.slice(c + 1).join(" ") : null;
  }
  if (EVALUATORS.has(name) || WRAPPERS.has(name)) return args.join(" ");
  if (name === "xargs") {
    // the program xargs runs is its first word that is not an option
    const k = args.findIndex((a) => !a.startsWith("-"));
    return k >= 0 && runsGit(args[k]) ? args.slice(k).join(" ") : null;
  }
  if (name === "find") {
    const k = args.findIndex((a) => /^-(exec|execdir|ok|okdir)$/.test(a));
    return k >= 0 && runsGit(args[k + 1] ?? "") ? args.slice(k + 1).join(" ") : null;
  }
  return null;
}

const runsGit = (word) => word.split(/[\\/]/).pop().replace(/\.(exe|cmd|bat)$/i, "").toLowerCase() === "git" || SHELLS.has(word) || PWSH.has(word);

function judgeStaging(git, run, folder, repo) {
  if (git.sub === "commit") {
    if (git.opts.has("all") && !git.opts.has("dry-run")) return refuse("TO-GIT-2", "TO-GIT-2: stage files by explicit path. `git commit -a` stages every tracked change before it commits, including work you did not review, such as another session's. Stage with `git add <path>`, then commit.");
    return PASS;
  }
  if (git.sub !== "add" && git.sub !== "stage") return PASS;
  const dry = git.opts.has("dry-run");
  const interactive = git.opts.has("patch") || git.opts.has("interactive") || git.opts.has("edit");
  if (dry || interactive) return PASS;
  for (let k = 0; k < git.paths.length; k++) {
    if (run.dynamic[git.pathAt[k]]) return unreadable("a path is built when the command runs");
  }
  if (git.opts.has("all")) return refuse("TO-GIT-2", `TO-GIT-2: stage files by explicit path. \`git add -A\` stages every change in the repository, including files nobody reviewed, such as another session's work. ${STAGE_BY_PATH}`);
  for (let k = 0; k < git.paths.length; k++) {
    const p = git.paths[k];
    const target = folder !== null ? joinPath(folder, p) : null;
    const bulk = BULK.has(p.replace(/\\/g, "/")) || (target !== null && (samePath(target, folder) || (repo !== null && samePath(target, repo))));
    if (bulk) return refuse("TO-GIT-2", `TO-GIT-2: stage files by explicit path. \`git add ${p}\` stages everything under it, including files nobody reviewed. ${STAGE_BY_PATH}`);
  }
  if (git.opts.has("update") && git.paths.length === 0) return refuse("TO-GIT-2", `TO-GIT-2: stage files by explicit path. \`git add -u\` with no path stages every tracked change. ${STAGE_BY_PATH}`);
  return PASS;
}

/** Judges one simple command at one place. text is the whole command, for a shell that reads a pipe. */
function judgeRun(run, place, startAdopted, text) {
  const acts = place.adoption === "adopted" || (place.adoption === "unknown" && (place.folder !== null || startAdopted));
  if (!acts) return PASS;
  if (run.dynamic[0]) return GIT_WORD.test(run.argv[0]) ? unreadable("the program's name is built when the command runs") : PASS;
  const carried = carriedText(run);
  if (carried === STDIN && GIT_WORD.test(text)) return unreadable(`${run.argv[0]} runs the commands it reads from a pipe`);
  if (typeof carried === "string" && GIT_WORD.test(carried)) return unreadable(`it runs a command through ${run.argv[0]}, which this version does not read yet`);
  if (run.argv[0] !== "git") return PASS;
  const git = parseGit(run.argv);
  if (git.unreadable) return unreadable(git.unreadable);
  if (!GUARDED_SUBS.has(git.sub)) return PASS;
  if (place.folder === null) return unreadable("the folder it runs in is not known");
  const r = judgeStaging(git, run, place.folder, place.repo);
  if (r.answer !== "pass" && place.adoption === "unknown") r.reason += " (AGENTS.md exists here but could not be read.)";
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
  const placed = await placeEach(steps, start, io, carried);
  let best = PASS;
  const keep = (r) => {
    if (RANK[r.answer] > RANK[best.answer]) best = r;
  };
  if (errors.length && GIT_WORD.test(text)) {
    const anyAdopted = startAdoption !== "not" || placed.some((p) => p.places.some((x) => x.adoption !== "not"));
    if (anyAdopted) keep(unreadable(errors[0]));
  }
  for (const p of placed) for (const place of p.places) keep(judgeRun(p.run, place, startAdopted, text));
  return { ...best, startAdopted };
}
