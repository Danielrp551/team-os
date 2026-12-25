#!/usr/bin/env node
// The team-os validator: checks the standard, the plugin, an instance and an adopted repository.
// Usage: node validate.mjs [<path>] [--base <ref>] [--format text|json] [--write-index] [--today YYYY-MM-DD]
// Exit codes: 0 no errors, 1 errors, 2 a broken run.
// Design: docs/initiatives/validator/design.md in the team-os repository.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { normalize } from "../lib/markdown.mjs";
import { parseArea, toRule, buildIndex, serializeIndex, compareIds } from "../lib/rules.mjs";
import { checks as standardChecks } from "./checks/standard.mjs";
import { checks as pluginChecks, readSkill, PLUGIN_ROOT } from "./checks/plugin.mjs";
import { checks as amendmentChecks } from "./checks/amendments.mjs";
import { checks as instanceChecks } from "./checks/instance.mjs";
import { checks as repoChecks } from "./checks/repo.mjs";
import { findBlock, projectStandard } from "../lib/repo.mjs";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN_DIR = path.resolve(SCRIPT_DIR, "..");

export const ALL_CHECKS = [...standardChecks, ...pluginChecks, ...amendmentChecks, ...instanceChecks, ...repoChecks];

const CODE = /\.(py|js|mjs|cjs|ts|tsx|jsx|vue|svelte|go|java|kt|rb|php|cs|rs|swift|scala|dart|ex|exs|c|cc|cpp|h|hpp|tf|sql|sh)$/i;
const VENDORED = /(^|\/)(node_modules|vendor|third_party)\//;

export class UsageError extends Error {}

/** Parses command-line arguments into options. Throws UsageError on a bad one. */
export function parseArgs(argv) {
  const opts = { path: ".", format: "text", writeIndex: false, today: null, base: null };
  let pathSet = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--format") {
      const v = argv[++i];
      if (v !== "text" && v !== "json") throw new UsageError(`--format takes text or json, not "${v}"`);
      opts.format = v;
    } else if (a === "--base") {
      const v = argv[++i];
      if (!v || v.startsWith("-")) throw new UsageError("--base takes a git ref");
      opts.base = v;
    } else if (a === "--write-index") {
      opts.writeIndex = true;
    } else if (a === "--today") {
      const v = argv[++i];
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v || "")) throw new UsageError(`--today takes a date YYYY-MM-DD, not "${v}"`);
      opts.today = v;
    } else if (a.startsWith("-")) {
      throw new UsageError(`unknown option ${a}`);
    } else if (!pathSet) {
      opts.path = a;
      pathSet = true;
    } else {
      throw new UsageError(`unexpected argument ${a}`);
    }
  }
  return opts;
}

const toPosix = (p) => p.split(path.sep).join("/");

function git(root, args) {
  const r = gitRun(root, args);
  return r.ok ? r.stdout : null;
}

/**
 * Asks git whether a path is ignored by the repository's own .gitignore files only (TO-TST-10).
 * A person's global excludes, their clone's info/exclude and their git template protect nobody else,
 * and case-insensitive matching depends on the machine. So git is pointed at an empty git directory,
 * made without a template, with the repository as its work tree. The directory is made on first use.
 */
function ignoreAsker(root) {
  let blank = null;
  return {
    isIgnored(rel) {
      if (!blank) {
        blank = fs.mkdtempSync(path.join(os.tmpdir(), "team-os-ignore-"));
        execFileSync("git", ["init", "--quiet", "--bare", "--template=", blank], { stdio: "ignore" });
      }
      const args = ["--git-dir", blank, "--work-tree", root, "-c", "core.excludesFile=", "-c", "core.ignoreCase=false", "check-ignore", "-q", "--no-index", "--", rel];
      try {
        execFileSync("git", args, { stdio: "ignore" });
        return true;
      } catch {
        return false;
      }
    },
    dispose() {
      if (blank) fs.rmSync(blank, { recursive: true, force: true });
      blank = null;
    },
  };
}

/** Runs git and keeps its stderr, so a failure can say why. */
function gitRun(root, args) {
  try {
    const stdout = execFileSync("git", ["-C", root, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    return { ok: true, stdout, stderr: "" };
  } catch (e) {
    return { ok: false, stdout: "", stderr: String(e.stderr || "").trim() };
  }
}

const resolves = (root, ref) => gitRun(root, ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]);
const zList = (s) => (s || "").split("\0").filter(Boolean).map(toPosix);

/**
 * Finds the commit the current state is compared with: always a merge base.
 * Returns { base, note }: base is { ref, sha, how, changed, show } or null, with the reason in note.
 * Throws UsageError when an explicit or a CI base cannot be resolved.
 */
function resolveBase(root, opts, env) {
  const inGit = git(root, ["rev-parse", "--is-inside-work-tree"]) !== null;
  if (!inGit) {
    if (opts.base) throw new UsageError(`--base ${opts.base}: ${root} is not a git repository`);
    return { base: null, note: "not a git repository" };
  }
  const hasHead = resolves(root, "HEAD").ok;
  const mergeBase = (ref, fail) => {
    const r = gitRun(root, ["merge-base", ref, "HEAD"]);
    if (!r.ok) throw new UsageError(`${fail}: ${r.stderr || "git found no merge base with HEAD"}`);
    return r.stdout.trim();
  };
  const workingChanges = (sha) => new Set([
    ...zList(git(root, ["diff", "--name-only", "-z", "--no-renames", sha])),
    ...zList(git(root, ["ls-files", "-z", "--others", "--exclude-standard"])),
  ]);
  const make = (ref, sha, how, changed) => ({
    base: {
      ref,
      sha,
      how,
      changed,
      show(file) {
        const r = gitRun(root, ["show", `${sha}:${file}`]);
        return r.ok ? normalize(r.stdout) : null;
      },
      list(dir) {
        return zList(git(root, ["ls-tree", "-r", "-z", "--name-only", sha, "--", dir]));
      },
    },
    note: null,
  });

  if (opts.base) {
    const r = resolves(root, opts.base);
    if (!r.ok) throw new UsageError(`--base ${opts.base}: git cannot resolve it${r.stderr ? ` (${r.stderr})` : ""}`);
    if (!hasHead) throw new UsageError(`--base ${opts.base}: the repository has no commit yet`);
    const sha = mergeBase(opts.base, `--base ${opts.base}`);
    return make(opts.base, sha, "--base", workingChanges(sha));
  }

  if (env.PRE_COMMIT === "1") {
    if (!hasHead) return { base: null, note: "pre-commit on the first commit, which has nothing to compare with" };
    const upstream = gitRun(root, ["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{upstream}"]);
    const ref = upstream.ok ? upstream.stdout.trim() : "HEAD";
    const sha = upstream.ok ? mergeBase(ref, `the upstream ${ref}`) : git(root, ["rev-parse", "HEAD"]).trim();
    const changed = new Set(zList(git(root, ["diff", "--cached", "--name-only", "-z", "--no-renames", sha])));
    return make(ref, sha, upstream.ok ? "pre-commit, against what was pushed" : "pre-commit, against HEAD", changed);
  }

  if (env.GITHUB_ACTIONS === "true") {
    const name = env.GITHUB_EVENT_NAME || "unknown";
    let event;
    try {
      event = JSON.parse(fs.readFileSync(env.GITHUB_EVENT_PATH, "utf8"));
    } catch (e) {
      throw new UsageError(`the GitHub event file cannot be read (${env.GITHUB_EVENT_PATH || "GITHUB_EVENT_PATH is not set"}): ${e.message}`);
    }
    const needFetch = (what) => `${what} is not in the clone; check out with fetch-depth: 0`;
    let ref = null;
    let how = null;
    if (name === "pull_request" || name === "pull_request_target") {
      ref = event.pull_request && event.pull_request.base && event.pull_request.base.sha;
      how = `${name}, its base`;
      if (!ref) throw new UsageError(`the ${name} event has no pull_request.base.sha`);
    } else if (name === "merge_group") {
      ref = event.merge_group && event.merge_group.base_sha;
      how = "merge_group, its base";
      if (!ref) throw new UsageError("the merge_group event has no merge_group.base_sha");
    } else if (name === "push") {
      const pushedRef = env.GITHUB_REF || event.ref || "";
      if (pushedRef.startsWith("refs/tags/")) return { base: null, note: "a tag push has no base" };
      if (event.deleted) return { base: null, note: "a deleted ref has no base" };
      const before = event.before || "";
      if (before && !/^0+$/.test(before) && resolves(root, before).ok) {
        ref = before;
        how = "push, the commit before it";
      } else {
        const def = event.repository && event.repository.default_branch;
        if (!def) throw new UsageError("the push event names no default branch to fall back on");
        ref = `origin/${def}`;
        how = /^0+$/.test(before) || !before ? "push of a new branch, the default branch" : "push, the default branch, because the commit before it is not in the clone";
      }
    } else {
      return { base: null, note: `the ${name} event has no base` };
    }
    if (!resolves(root, ref).ok) throw new UsageError(needFetch(`the base ${ref} of the ${name} event`));
    const sha = mergeBase(ref, `the base ${ref} of the ${name} event`);
    return make(ref, sha, how, workingChanges(sha));
  }

  return { base: null, note: "no base: pass --base <ref>, or run inside pre-commit or GitHub Actions" };
}

/** The files to check, relative and with forward slashes, sorted. */
function enumerate(root) {
  const listed = git(root, ["ls-files", "-z", "--cached", "--others", "--exclude-standard"]);
  let files;
  if (listed !== null) {
    files = listed.split("\0").filter(Boolean).filter((f) => fs.existsSync(path.join(root, f)));
  } else {
    files = [];
    const walk = (dir) => {
      for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
        if (e.name === ".git" || e.name === "node_modules") continue;
        const rel = dir ? `${dir}/${e.name}` : e.name;
        if (e.isDirectory()) walk(rel);
        else files.push(rel);
      }
    };
    walk("");
  }
  return [...new Set(files.map(toPosix))].sort();
}

/** The GitHub slug of the origin remote, such as owner/repo, or null. */
function remoteSlug(root) {
  const url = git(root, ["remote", "get-url", "origin"]);
  if (!url) return null;
  const m = url.trim().match(/github\.com[:/]+([^/]+\/[^/]+?)(?:\.git)?\/?$/i);
  return m ? m[1] : null;
}

/** An existence test that is case-sensitive on every platform. */
function makeExists(root) {
  const listings = new Map();
  const list = (dir) => {
    if (!listings.has(dir)) {
      try {
        listings.set(dir, new Set(fs.readdirSync(path.join(root, dir))));
      } catch {
        listings.set(dir, null);
      }
    }
    return listings.get(dir);
  };
  return (rel) => {
    if (rel === "." || rel === "") return true;
    const parts = rel.split("/");
    let dir = "";
    for (const part of parts) {
      const names = list(dir);
      if (!names || !names.has(part)) return false;
      dir = dir ? `${dir}/${part}` : part;
    }
    return true;
  };
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

/** Builds everything the checks read. */
function buildContext(root, opts, env) {
  const files = enumerate(root);
  const texts = new Map();
  const text = (rel) => {
    if (!texts.has(rel)) texts.set(rel, normalize(fs.readFileSync(path.join(root, rel), "utf8")));
    return texts.get(rel);
  };
  const exists = makeExists(root);

  const hasMarketplace = fs.existsSync(path.join(root, ".claude-plugin", "marketplace.json"));
  let marketplace = null;
  if (hasMarketplace) {
    try {
      marketplace = JSON.parse(text(".claude-plugin/marketplace.json"));
    } catch (e) {
      throw new UsageError(`.claude-plugin/marketplace.json cannot be parsed: ${e.message}`);
    }
  }
  const plugins = marketplace ? readPlugins(root, marketplace, text(".claude-plugin/marketplace.json"), files, text) : [];
  const { base, note } = resolveBase(root, opts, env);

  const standardDirs = [];
  if (hasMarketplace && fs.existsSync(path.join(root, "plugins"))) {
    for (const e of fs.readdirSync(path.join(root, "plugins"), { withFileTypes: true })) {
      if (e.isDirectory() && fs.existsSync(path.join(root, "plugins", e.name, "standard"))) standardDirs.push(`plugins/${e.name}/standard`);
    }
  }
  if (fs.existsSync(path.join(root, "plugin", "standard"))) standardDirs.push("plugin/standard");
  const repo = readRepo(root, files, text, exists);
  if (repo && repo.projectDir && !standardDirs.includes(repo.projectDir)) standardDirs.push(repo.projectDir);
  standardDirs.sort();

  const standards = standardDirs.map((dir) => {
    const areas = [];
    const declarations = [];
    for (const f of files) {
      if (!f.startsWith(dir + "/") || !f.endsWith(".md") || f.slice(dir.length + 1).includes("/")) continue;
      const area = parseArea(text(f));
      if (area.isArea) areas.push({ file: f, area });
      else if (area.isDeclarations) declarations.push(f);
    }
    const index = buildIndex(areas.map(({ file, area }) => ({ file: file.slice(dir.length + 1), area })));
    return { dir, areas, declarations, index, level: index.level, prefix: index.prefix };
  });

  const baseStandards = new Map();
  if (base) {
    for (const s of standards) {
      const areas = [];
      for (const f of base.list(s.dir)) {
        if (!f.endsWith(".md") || f.slice(s.dir.length + 1).includes("/")) continue;
        const area = parseArea(base.show(f) || "");
        if (area.isArea) areas.push({ file: f, area });
      }
      baseStandards.set(s.dir, { dir: s.dir, areas });
    }
  }

  const coreRules = new Map();
  const core = standards.find((s) => s.level === "core");
  if (core) {
    for (const { file, area } of core.areas) {
      for (const block of area.blocks) {
        const r = toRule(block, file);
        if (r.valid && !r.tombstone) coreRules.set(r.id, r);
      }
    }
  } else {
    const shipped = path.join(PLUGIN_DIR, "standard", "index.json");
    if (fs.existsSync(shipped)) {
      for (const r of JSON.parse(fs.readFileSync(shipped, "utf8")).rules || []) coreRules.set(r.id, r);
    }
  }

  const linkFiles = hasMarketplace
    ? files.filter((f) => f.toLowerCase().endsWith(".md"))
    : files.filter((f) => f.toLowerCase().endsWith(".md") && standardDirs.some((d) => f.startsWith(d + "/")));

  return {
    root,
    files,
    text,
    exists,
    standards,
    coreRules,
    remote: remoteSlug(root),
    linkFiles,
    marketplace,
    plugins,
    base,
    baseNote: note,
    baseStandards,
    repo,
    isInstance: fs.existsSync(path.join(root, "core.lock")) || Boolean(marketplace && Array.isArray(marketplace.plugins) && marketplace.plugins.some((p) => p && p.name === "team-os" && typeof p.source === "object")),
    declarationsTemplate: readIfExists(path.join(PLUGIN_DIR, "templates", "instance", "declarations.md")),
    isDir: (rel) => {
      try {
        return fs.statSync(path.join(root, rel)).isDirectory();
      } catch {
        return false;
      }
    },
    today: opts.today || today(),
  };
}

/** The adopted repository, when the root AGENTS.md holds a team-os block, or null. */
function readRepo(root, files, text, exists) {
  if (!exists("AGENTS.md")) return null;
  const block = findBlock(text("AGENTS.md"));
  if (!block) return null;
  const standardLine = block.lines.find((l) => l.label === "Standard");
  const projectPath = standardLine ? projectStandard(standardLine.value) : null;
  const projectDir = projectPath && !projectPath.startsWith("..") && fs.existsSync(path.join(root, projectPath)) && fs.statSync(path.join(root, projectPath)).isDirectory() ? path.posix.normalize(projectPath) : null;

  const readJson = (rel) => {
    if (!exists(rel)) return { missing: true };
    try {
      return { value: JSON.parse(text(rel)) };
    } catch (e) {
      return { error: e.message };
    }
  };
  const settings = readJson(".claude/settings.json");
  const adoptionRead = readJson(".team-os/adoption.json");
  const adoption = adoptionRead.value && typeof adoptionRead.value === "object" ? adoptionRead.value : null;
  const adoptionError = adoptionRead.missing ? ".team-os/adoption.json is missing; adopt-repo writes it" : adoptionRead.error ? `.team-os/adoption.json cannot be read: ${adoptionRead.error}` : null;
  const deny = adoption && adoption.company && Array.isArray(adoption.company.deny) && adoption.company.deny.length ? adoption.company.deny : null;

  const isBinary = (rel) => {
    try {
      const fd = fs.openSync(path.join(root, rel), "r");
      const buf = Buffer.alloc(8000);
      const n = fs.readSync(fd, buf, 0, 8000, 0);
      fs.closeSync(fd);
      return buf.subarray(0, n).includes(0);
    } catch {
      return true;
    }
  };
  const markerFiles = files.filter((f) => !/\.md$/i.test(f) && !f.startsWith(".team-os/") && !isBinary(f));

  return {
    block,
    projectDir,
    hasCode: files.some((f) => CODE.test(f) && !VENDORED.test(f)),
    settings,
    adoption,
    adoptionError,
    adoptionDeny: deny,
    adoptionShared: adoption && adoption.company ? adoption.company.sharedBranches : undefined,
    adoptionProduction: adoption && adoption.company ? adoption.company.production : undefined,
    markerFiles,
    ...ignoreAsker(root),
  };
}

function readIfExists(file) {
  try {
    return normalize(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

/** The 1-based line of the first occurrence of a string, or 1. */
function lineOf(text, needle) {
  const i = text.indexOf(needle);
  return i < 0 ? 1 : text.slice(0, i).split("\n").length;
}

/** The local plugins a marketplace lists, with their manifest and skills. */
function readPlugins(root, marketplace, marketText, files, text) {
  const out = [];
  for (const entry of Array.isArray(marketplace.plugins) ? marketplace.plugins : []) {
    if (!entry || typeof entry.source !== "string" || !entry.source.startsWith("./")) continue;
    const dir = path.posix.normalize(entry.source).replace(/\/$/, "");
    const line = lineOf(marketText, JSON.stringify(entry.source));
    const plugin = { name: entry.name || dir, source: entry.source, dir, line, outside: dir.startsWith(".."), exists: false, skills: [], version: null, versionLine: 1 };
    out.push(plugin);
    if (plugin.outside || !fs.existsSync(path.join(root, dir)) || !fs.statSync(path.join(root, dir)).isDirectory()) continue;
    plugin.exists = true;
    const manifest = `${dir}/.claude-plugin/plugin.json`;
    if (fs.existsSync(path.join(root, manifest))) {
      const mt = text(manifest);
      try {
        const v = JSON.parse(mt).version;
        plugin.version = typeof v === "string" ? v : null;
      } catch {
        plugin.version = null;
      }
      plugin.versionLine = lineOf(mt, '"version"');
    }
    const prefix = `${dir}/skills/`;
    const namesRoot = new Set();
    for (const f of files) {
      if (!f.startsWith(prefix)) continue;
      const parts = f.slice(prefix.length).split("/");
      if (parts.length >= 2 && text(f).includes(PLUGIN_ROOT)) namesRoot.add(parts[0]);
    }
    for (const f of files) {
      if (!f.startsWith(prefix)) continue;
      const parts = f.slice(prefix.length).split("/");
      if (parts.length === 2 && parts[1] === "SKILL.md") plugin.skills.push(readSkill(f, parts[0], text(f), namesRoot.has(parts[0])));
    }
  }
  return out;
}

function severityOf(check, ctx) {
  if (check.severityFrom === "contract") return "error";
  if (check.severityFrom === "warning") return "warning";
  const rule = ctx.coreRules.get(check.severityFrom);
  return rule && rule.state === "block" ? "error" : "warning";
}

function compareFindings(a, b) {
  if (a.file !== b.file) return a.file < b.file ? -1 : 1;
  if (a.line !== b.line) return a.line - b.line;
  if (a.check !== b.check) return a.check < b.check ? -1 : 1;
  return a.message < b.message ? -1 : a.message > b.message ? 1 : 0;
}

/** Escapes a workflow-command message the way @actions/core does. */
export function escapeData(s) {
  return String(s).replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
}

/** Escapes a workflow-command property the way @actions/core does. */
export function escapeProperty(s) {
  return escapeData(s).replace(/:/g, "%3A").replace(/,/g, "%2C");
}

/** GitHub annotations for at most 10 errors and 10 warnings, and the full list for the job summary. */
export function githubOutput(findings) {
  const lines = [];
  for (const severity of ["error", "warning"]) {
    for (const f of findings.filter((x) => x.severity === severity).slice(0, 10)) {
      lines.push(`::${severity} file=${escapeProperty(f.file)},line=${f.line},title=${escapeProperty(f.check)}::${escapeData(f.message)}`);
    }
  }
  const summary = ["## team-os validator", ""];
  if (findings.length === 0) summary.push("No problems.");
  for (const f of findings) summary.push(`- \`${f.file}:${f.line}\` ${f.severity} ${f.check}: ${f.message}`);
  return { annotations: lines, summary: summary.join("\n") + "\n" };
}

function readVersion() {
  try {
    return JSON.parse(fs.readFileSync(path.join(PLUGIN_DIR, ".claude-plugin", "plugin.json"), "utf8")).version;
  } catch {
    return "unknown";
  }
}

/**
 * Runs the validator. Returns { code, stdout, findings, report }.
 * `checks` defaults to every check; tests pass a subset to see each check matter.
 */
export function run(opts, checks = ALL_CHECKS, env = process.env) {
  const started = Date.now();
  const root = path.resolve(opts.path);
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) throw new UsageError(`the path ${opts.path} is not a folder`);

  const ctx = buildContext(root, opts, env);

  if (opts.writeIndex) {
    for (const s of ctx.standards) {
      if (s.areas.length) fs.writeFileSync(path.join(root, s.dir, "index.json"), serializeIndex(s.index));
    }
  }

  const findings = [];
  try {
    for (const check of checks) {
      const severity = check.severityFrom === "finding" ? null : severityOf(check, ctx);
      for (const f of check.run(ctx)) {
        const own = severity || (ctx.coreRules.get(f.rule) && ctx.coreRules.get(f.rule).state === "block" ? "error" : "warning");
        findings.push({ ...f, severity: own, scope: check.scope });
      }
    }
  } finally {
    if (ctx.repo) ctx.repo.dispose();
  }
  findings.sort(compareFindings);

  const scopes = [];
  for (const s of ctx.standards) scopes.push({ scope: "standard", path: s.dir });
  for (const p of ctx.plugins) if (p.exists) scopes.push({ scope: "plugin", path: p.dir });
  if (ctx.isInstance) scopes.push({ scope: "instance", path: "." });
  if (ctx.repo) scopes.push({ scope: "repository", path: "." });
  if (ctx.linkFiles.length) scopes.push({ scope: "links", path: null });

  const count = (list) => ({
    errors: list.filter((f) => f.severity === "error").length,
    warnings: list.filter((f) => f.severity === "warning").length,
  });

  const summaries = [];
  for (const s of ctx.standards) {
    const mine = findings.filter((f) => f.scope === "standard" && (f.file === s.dir || f.file.startsWith(s.dir + "/")));
    summaries.push({ scope: "standard", path: s.dir, rules: s.index.rules.length, ...count(mine) });
  }
  for (const p of ctx.plugins) {
    if (!p.exists) continue;
    const mine = findings.filter((f) => f.scope === "plugin" && f.file.startsWith(p.dir + "/"));
    summaries.push({ scope: "plugin", path: p.dir, version: p.version, skills: p.skills.length, ...count(mine) });
  }
  if (ctx.isInstance) {
    const decl = ctx._instance;
    const required = decl ? decl.required.length : 0;
    const present = decl ? decl.required.filter((r) => decl.parsed.sections.some((s) => s.id === r.id)).length : 0;
    summaries.push({ scope: "instance", required, present, ...count(findings.filter((f) => f.scope === "instance")) });
  }
  if (ctx.repo) {
    const level = (ctx.repo.adoption && ctx.repo.adoption.level) || "unknown";
    summaries.push({ scope: "repository", level, ...count(findings.filter((f) => f.scope === "repository")) });
  }
  if (ctx.linkFiles.length) {
    summaries.push({ scope: "links", files: ctx.linkFiles.length, remote: ctx.remote, ...count(findings.filter((f) => f.scope === "links")) });
  }

  const queue = ctx.standards.map((s) => ({
    path: s.dir,
    review: s.index.rules.filter((r) => r.strength === "MUST" && r.enforcedBy === "review").map((r) => r.id).sort(compareIds),
    toBuild: s.index.rules.filter((r) => r.strength === "MUST" && r.enforcedBy === "to build").map((r) => r.id).sort(compareIds),
  }));

  const skipped = checks.filter((c) => c.needsBase).map((c) => c.id);
  const baseReport = ctx.base ? { ref: ctx.base.ref, sha: ctx.base.sha, how: ctx.base.how } : { skipped: ctx.baseNote };
  const baseLine = ctx.base
    ? `base: ${ctx.base.ref} (${ctx.base.sha.slice(0, 7)}, ${ctx.base.how})`
    : `base: none (${ctx.baseNote})${skipped.length ? `; ${skipped.join(", ")} skipped` : ""}`;

  const totals = count(findings);
  const code = totals.errors > 0 ? 1 : 0;
  const version = readVersion();
  const out = [];

  if (opts.format === "json") {
    const report = {
      version,
      scopes,
      base: baseReport,
      findings: findings.map(({ file, line, severity, check, rule, message }) => ({ file, line, severity, check, rule, message })),
      summary: { ...totals, scopes: summaries },
      queue,
    };
    out.push(JSON.stringify(report, null, 2));
    return { code, stdout: out.join("\n") + "\n", findings, report };
  }

  const scopeText = scopes.map((s) => (s.scope === "links" ? `links (${ctx.linkFiles.length} files)` : `${s.scope} (${s.path})`)).join(", ");
  out.push(`team-os validator ${version} · scopes: ${scopeText || "none"}`);
  out.push(baseLine);
  for (const f of findings) out.push(`${f.file}:${f.line}: ${f.severity} ${f.check} ${f.message}`);
  for (const s of summaries) {
    if (s.scope === "standard") out.push(`standard ${s.path}: ${s.rules} rules, ${s.errors} errors, ${s.warnings} warnings`);
    else if (s.scope === "repository") out.push(`repository: ${s.level}, ${s.errors} errors, ${s.warnings} warnings`);
    else if (s.scope === "instance") out.push(`instance: ${s.present} of ${s.required} declarations, ${s.errors} errors, ${s.warnings} warnings`);
    else if (s.scope === "plugin") out.push(`plugin ${s.path}: version ${s.version ?? "none"}, ${s.skills} skills, ${s.errors} errors, ${s.warnings} warnings`);
    else out.push(`links: ${s.files} files, ${s.errors} errors, ${s.warnings} warnings${s.remote ? "" : " (absolute GitHub links not checked: no origin remote)"}`);
  }
  for (const q of queue) {
    out.push(`queue ${q.path}, MUST enforced by review (${q.review.length}): ${q.review.join(", ") || "none"}`);
    out.push(`queue ${q.path}, MUST enforced by to build (${q.toBuild.length}): ${q.toBuild.join(", ") || "none"}`);
  }

  if (env.GITHUB_ACTIONS === "true") {
    const gh = githubOutput(findings);
    out.push(...gh.annotations);
    if (env.GITHUB_STEP_SUMMARY) fs.appendFileSync(env.GITHUB_STEP_SUMMARY, gh.summary);
  }

  out.push(`done: ${totals.errors} errors, ${totals.warnings} warnings in ${Date.now() - started} ms`);
  return { code, stdout: out.join("\n") + "\n", findings };
}

function main() {
  try {
    const opts = parseArgs(process.argv.slice(2));
    const result = run(opts);
    process.stdout.write(result.stdout);
    process.exitCode = result.code;
  } catch (e) {
    const reason = e instanceof UsageError ? e.message : `internal error: ${e && e.stack ? e.stack : e}`;
    process.stderr.write(`team-os validator: ${reason}\n`);
    process.exitCode = 2;
  }
}

const invoked = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) main();
