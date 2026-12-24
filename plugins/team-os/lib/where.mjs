// Which folder and repository each command acts on, and whether that repository is adopted.
// Pure: it imports only the reader's own files, and touches files only through the io it is given:
//   io.kind(path)  -> "file" | "dir" | null
//   io.read(path)  -> the text, or a throw
// See docs/initiatives/hooks/phases/F1-skeleton/PLAN.md.

import { findBlock } from "./repo.mjs";
import { parseGit } from "./git-args.mjs";
import { compile } from "./production.mjs";

const DRIVE = /^[A-Za-z]:(\/|$)/;

/** An io that asks each path at most once: one call of a guard reads a file once, however many commands name it. */
export function memoIo(io) {
  const kinds = new Map();
  const texts = new Map();
  const once = (map, fn) => (p) => {
    const k = pathKey(normalize(p));
    if (!map.has(k)) map.set(k, fn(p));
    return map.get(k);
  };
  const memo = { kind: once(kinds, (p) => io.kind(p)), read: once(texts, (p) => io.read(p)) };
  // a folder's listing, when the io can list (the mod and the tests can; the replay reads files only)
  if (typeof io.list === "function") memo.list = (p) => io.list(p);
  return memo;
}

/** Whether a path is in Windows form: it starts with a drive letter. */
export const isWindowsForm = (p) => DRIVE.test(String(p).replace(/\\/g, "/"));

/** The key two paths are compared by: without case only in Windows form. */
export const pathKey = (p) => (p === null || p === undefined ? null : isWindowsForm(p) ? p.toLowerCase() : p);

export const samePath = (a, b) => a !== null && b !== null && pathKey(normalize(a)) === pathKey(normalize(b));

function normalize(p) {
  let s = String(p).replace(/\\/g, "/");
  let root = "";
  const d = /^([A-Za-z]):(\/|$)/.exec(s);
  if (d) { root = `${d[1].toUpperCase()}:`; s = s.slice(2); }
  const absolute = s.startsWith("/");
  const out = [];
  for (const part of s.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") { if (out.length) out.pop(); continue; }
    out.push(part);
  }
  const body = out.join("/");
  if (root) return body ? `${root}/${body}` : `${root}/`.replace(/\/$/, "");
  return absolute ? `/${body}` : body;
}

/** Joins a relative or absolute path onto a folder. Returns null when the result cannot be known. */
export function joinPath(base, rel) {
  if (base === null || base === undefined || rel === null || rel === undefined) return null;
  let r = String(rel).replace(/\\/g, "/");
  if (r === "~" || r.startsWith("~/")) return null;
  if (isWindowsForm(base)) {
    const m = /^\/(?:cygdrive\/)?([A-Za-z])(\/.*)?$/.exec(r);
    if (m) r = `${m[1].toUpperCase()}:${m[2] ?? "/"}`;
    else if (r.startsWith("/")) return null; // a path of Git Bash's own root, such as /tmp
    if (DRIVE.test(r)) return normalize(r);
    return normalize(`${base}/${r}`);
  }
  return normalize(r.startsWith("/") ? r : `${base}/${r}`);
}

const parent = (p) => {
  const n = normalize(p);
  const k = n.lastIndexOf("/");
  if (k <= 0) return n.startsWith("/") && n.length > 1 ? "/" : null;
  const up = n.slice(0, k);
  return /^[A-Za-z]:$/.test(up) ? up : up;
};

/** The repository root a folder belongs to: the nearest folder upward that holds .git. */
export async function repoOf(folder, io, fresh = null) {
  if (folder === null || folder === undefined) return null;
  for (let p = normalize(folder); p; ) {
    if (fresh && fresh.has(pathKey(p))) return p;
    if (await io.kind(`${p}/.git`)) return p;
    const up = parent(p);
    if (!up || up === p) return null;
    p = up;
  }
  return null;
}

/** "adopted", "not", or "unknown" when AGENTS.md exists but cannot be read. */
export async function adoptionOf(root, io) {
  if (root === null || root === undefined) return "not";
  const file = `${root}/AGENTS.md`;
  const kind = await io.kind(file);
  if (kind === null) return "not";
  if (kind !== "file") return "unknown";
  let text;
  try {
    text = await io.read(file);
  } catch {
    return "unknown";
  }
  const b = findBlock(text);
  return b && !b.fenced && b.end !== null ? "adopted" : "not";
}

const MKDIR = new Set(["mkdir", "md", "new-item", "ni"]);

/** The folders that a mkdir-like command creates. */
function madeBy(argv, folder) {
  const name = argv[0];
  if (!MKDIR.has(name)) return [];
  if ((name === "new-item" || name === "ni") && !argv.some((a) => /^directory$/i.test(a))) return [];
  const out = [];
  for (let k = 1; k < argv.length; k++) {
    const a = argv[k];
    if (a.startsWith("-")) { if (/^-(ItemType|Path|Name)$/i.test(a)) { if (/^-(ItemType)$/i.test(a)) k++; } continue; }
    const p = joinPath(folder, a);
    if (p) out.push(p);
  }
  return out;
}

/**
 * Places every simple command of a reader's steps: for each, the folders it acts on, their
 * repository and its adoption. A cd to a folder that does not exist judges the next commands in
 * both folders. Returns [{ run, places: [{ folder, repo, adoption }] }]. When carried is given, its
 * fresh and made sets are shared with the caller, and carried.end receives the folder after the command.
 */
export async function placeEach(steps, start, io, carried = {}) {
  const out = [];
  const fresh = carried.fresh ?? new Set();
  const made = carried.made ?? new Set();
  const exists = async (p) => made.has(pathKey(p)) || fresh.has(pathKey(p)) || (await io.kind(p)) !== null;

  async function walk(list, state) {
    for (const s of list) {
      if (s.kind === "scope") {
        await walk(s.steps, { ...state, stack: [...state.stack] });
        continue;
      }
      if (s.kind === "assign") {
        // a variable set for the commands after it, as PowerShell's $env:NAME=value or cmd's set
        out.push({ assign: s });
        continue;
      }
      if (s.kind === "cd") {
        let next;
        if (s.dynamic) next = /^git\s+rev-parse\s+--show-toplevel\s*$/.test(s.sub ?? "") ? await repoOf(state.cwd, io, fresh) : null;
        else if (s.back) next = state.prev;
        else if (s.pop) next = state.stack.length ? state.stack.pop() : null;
        else if (s.to === null) next = null;
        else next = joinPath(state.cwd, s.to);
        if (s.push) state.stack.push(state.cwd);
        state.alt = next !== null && !(await exists(next)) ? state.cwd : null;
        state.prev = state.cwd;
        state.cwd = next;
        continue;
      }
      // a run
      const folders = [state.cwd, ...(state.alt !== null && state.alt !== undefined ? [state.alt] : [])];
      let targets = folders;
      let git = null;
      if (s.argv[0] === "git" && !s.dynamic[0]) {
        git = parseGit(s.argv);
        if (git.cd.length) targets = git.cdAt.some((k) => s.dynamic[k]) ? [null] : folders.map((f) => git.cd.reduce((acc, c) => joinPath(acc, c), f));
        if (s.env.GIT_DIR !== undefined || s.env.GIT_WORK_TREE !== undefined || git.gitDir !== null || git.workTree !== null) targets = [null];
      }
      const places = [];
      for (const f of targets) {
        const repo = f === null ? null : await repoOf(f, io, fresh);
        const adoption = f === null ? "unknown" : fresh.has(pathKey(repo)) ? "not" : await adoptionOf(repo, io);
        places.push({ folder: f, repo, adoption });
      }
      out.push({ run: s, places });
      // what the command leaves behind, for the commands after it
      for (const f of targets) {
        if (f === null) continue;
        for (const p of madeBy(s.argv, f)) made.add(pathKey(p));
        if (git && git.sub === "init") {
          const dir = git.words.find((w) => !w.startsWith("-"));
          const p = joinPath(f, dir ?? ".");
          if (p) { fresh.add(pathKey(p)); made.add(pathKey(p)); }
        }
        if (git && git.sub === "clone") {
          const plain = git.words.filter((w) => !w.startsWith("-"));
          const dir = plain[1] ?? (plain[0] ? plain[0].replace(/[\\/]+$/, "").split(/[\\/:]/).pop().replace(/\.git$/, "") : null);
          const p = dir ? joinPath(f, dir) : null;
          if (p) { fresh.add(pathKey(p)); made.add(pathKey(p)); }
        }
      }
    }
  }

  const top = { cwd: start === null ? null : normalize(start), prev: null, stack: [], alt: null };
  await walk(steps, top);
  carried.end = top.cwd;
  return out;
}

// ---------------------------------------------------------------------------------------------
// F2: the current branch and the shared branches. See docs/initiatives/hooks/phases/F2-carried-hooks-push/PLAN.md.

/** The git dir of a repository: its .git folder, or the folder a .git file names with "gitdir:". */
async function gitDirOf(repo, io) {
  const dot = `${repo}/.git`;
  const kind = await io.kind(dot);
  if (kind === "dir") return dot;
  if (kind !== "file") return null;
  const m = /^gitdir:\s*(.+?)\s*$/m.exec(await io.read(dot));
  return m ? joinPath(repo, m[1]) : null;
}

/** The current branch of a repository, from its git dir's HEAD; null when HEAD is detached or unknown. */
export async function branchOf(repo, io) {
  if (repo === null || repo === undefined) return null;
  try {
    const dir = await gitDirOf(repo, io);
    if (!dir) return null;
    const m = /^ref:\s*refs\/heads\/(.+?)\s*$/m.exec(await io.read(`${dir}/HEAD`));
    return m ? m[1] : null;
  } catch {
    return null;
  }
}

/**
 * The shared branches the company declares, from the repository's .team-os/adoption.json.
 * Returns { patterns, note }: note says why the list is empty when the file or the field is missing.
 */
export async function sharedOf(repo, io) {
  const none = (why) => ({ patterns: [], note: ` (No branch is known to be shared here: ${why}.)` });
  const { data, why } = await adoptionData(repo, io);
  if (why) return none(why);
  const list = data && data.company && data.company.sharedBranches;
  if (!Array.isArray(list)) return none(".team-os/adoption.json has no company.sharedBranches");
  return { patterns: list.filter((x) => typeof x === "string" && x !== ""), note: "" };
}

/** A repository's .team-os/adoption.json: { data }, or { why } it cannot be had. Read once per call through io. */
export async function adoptionData(repo, io) {
  const file = `${repo}/.team-os/adoption.json`;
  if (repo === null || repo === undefined || (await io.kind(file)) !== "file") return { why: ".team-os/adoption.json is missing" };
  try {
    return { data: JSON.parse(await io.read(file)) };
  } catch {
    return { why: ".team-os/adoption.json cannot be read" };
  }
}

/** The production patterns the company declares, from adoption.json: [{ pattern, compiled }]. A malformed entry is left out. */
export async function productionOf(repo, io) {
  const { data } = await adoptionData(repo, io);
  const list = data && data.company && data.company.production;
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const e of list) {
    const pattern = e && typeof e.pattern === "string" ? e.pattern : null;
    if (pattern && /^(Bash|PowerShell)\(.+\)$/s.test(pattern)) out.push({ pattern, compiled: compile(pattern) });
  }
  return out;
}

/** Whether a branch name matches a shared name or a pattern, where * matches any text. */
export function isShared(branch, patterns) {
  return patterns.some((p) => new RegExp(`^${p.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*")}$`).test(branch));
}
