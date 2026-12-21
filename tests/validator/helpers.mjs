// Helpers for the validator's tests: copy the clean fixture, seed one mistake, run the validator.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO = path.resolve(HERE, "..", "..");
export const VALIDATOR = path.join(REPO, "plugins", "team-os", "scripts", "validate.mjs");
export const FIXTURE = path.join(HERE, "fixtures", "core");
export const TODAY = "2026-12-21";

/** The environment for a child run: no GitHub Actions variables leak in from CI. */
export function cleanEnv(extra = {}) {
  const env = { ...process.env };
  delete env.GITHUB_ACTIONS;
  delete env.GITHUB_STEP_SUMMARY;
  return { ...env, ...extra };
}

/** Runs the validator as its own process. */
export function runCli(args, extraEnv = {}) {
  const r = spawnSync(process.execPath, [VALIDATOR, ...args], { encoding: "utf8", env: cleanEnv(extraEnv) });
  return { code: r.status, stdout: r.stdout, stderr: r.stderr };
}

/** Reads, changes and writes a file of a tree. Fails loudly when the change matches nothing. */
export function edit(dir, rel, change) {
  const file = path.join(dir, ...rel.split("/"));
  const before = fs.readFileSync(file, "utf8");
  const after = change(before);
  if (after === before) throw new Error(`the edit of ${rel} changed nothing`);
  fs.writeFileSync(file, after);
}

/** Replaces one exact piece of text in a file of a tree. */
export function replace(dir, rel, from, to) {
  edit(dir, rel, (t) => {
    if (!t.includes(from)) throw new Error(`${rel} does not contain ${JSON.stringify(from)}`);
    return t.replace(from, to);
  });
}

/**
 * A copy of the clean fixture in a temporary folder, as a git repository with an origin remote.
 * `seed(dir)` plants the mistake. The indexes are regenerated afterwards unless `reindex` is false,
 * so a seeded mistake does not also show up as a stale index.
 */
export function makeTree({ seed, reindex = true, remote = "https://github.com/acme-org/acme-core.git", git = true } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "team-os-validator-"));
  fs.cpSync(FIXTURE, dir, { recursive: true });
  if (git) {
    execFileSync("git", ["init", "-q"], { cwd: dir });
    if (remote) execFileSync("git", ["remote", "add", "origin", remote], { cwd: dir });
  }
  if (seed) seed(dir);
  if (reindex) {
    const r = runCli([dir, "--write-index", "--today", TODAY]);
    if (r.code === 2) throw new Error(`reindexing failed: ${r.stderr}`);
  }
  return dir;
}

/** Parses the problem lines of a text run. */
export function findingsOf(stdout) {
  const out = [];
  for (const line of stdout.split("\n")) {
    const m = line.match(/^(.+?):(\d+): (error|warning) (\S+) (.*)$/);
    if (m) out.push({ file: m[1], line: Number(m[2]), severity: m[3], check: m[4], message: m[5] });
  }
  return out;
}

/** The output of a text run with the elapsed time removed. */
export function withoutTime(stdout) {
  return stdout.replace(/ in \d+ ms$/m, " in <time> ms");
}

/** A sha-free fingerprint of every file in a folder, .git excluded. */
export function fingerprint(dir) {
  const out = [];
  const walk = (rel) => {
    for (const e of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) {
      if (e.name === ".git") continue;
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) walk(r);
      else out.push(`${r}\t${fs.readFileSync(path.join(dir, r)).toString("base64")}`);
    }
  };
  walk("");
  return out.sort().join("\n");
}
