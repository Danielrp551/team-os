#!/usr/bin/env node
// Replays a corpus of shell commands through the guards, as a session would have sent them.
//
//   node tests/hooks/replay.mjs <corpus.jsonl> --adopted <folder> [--adoption <file>] [--show]
//
// The corpus is one JSON object per line, { "tool": "Bash" | "PowerShell", "command": "...", "stream": "..." },
// in the order the session ran them. "stream" names the transcript, so the folder starts over for each one.
// The folder given with --adopted is treated as an adopted repository; the rest of the filesystem is read
// as it is. With --adoption, that file stands in for the folder's .team-os/adoption.json, so a
// company's shared branches and production patterns can be tried on the corpus. A folder a command enters persists to the next command while it stays inside --adopted, as
// Claude Code's Bash tool keeps it; outside, it returns to --adopted. The repositories a command creates
// with git init or git clone are remembered for the commands after it.
//
// It prints counts and decision times. With --show, it also prints each refused, asked or unreadable
// command, cut to 160 characters, for the person who reads them by hand. Corpora are private: never
// commit one, and never commit the output of --show.

import fs from "node:fs";
import path from "node:path";
import { judgeShell } from "../../plugins/team-os/lib/guards.mjs";
import { BLOCK } from "./helpers.mjs";
import { programsOf } from "../../plugins/team-os/lib/production.mjs";

const args = process.argv.slice(2);
const corpusPath = args.find((a) => !a.startsWith("--"));
const adopted = args[args.indexOf("--adopted") + 1];
const show = args.includes("--show");
const adoptionFile = args.includes("--adoption") ? args[args.indexOf("--adoption") + 1] : null;
if (!corpusPath || !adopted || args.indexOf("--adopted") < 0) {
  console.error("usage: node tests/hooks/replay.mjs <corpus.jsonl> --adopted <folder> [--show]");
  process.exit(2);
}

const root = path.resolve(adopted).replace(/\\/g, "/");
const key = (p) => (/^[A-Za-z]:/.test(p) ? p.toLowerCase() : p);
const agents = key(`${root}/AGENTS.md`);
const adoptionKey = key(`${root}/.team-os/adoption.json`);
const adoptionText = adoptionFile ? fs.readFileSync(adoptionFile, "utf8") : null;
const programs = adoptionText ? programsOf(((JSON.parse(adoptionText).company || {}).production || []).map((e) => e.pattern)) : [];
const io = {
  async kind(p) {
    if (key(p.replace(/\\/g, "/")) === agents) return "file";
    if (adoptionText && key(p.replace(/\\/g, "/")) === adoptionKey) return "file";
    try {
      return fs.statSync(p).isDirectory() ? "dir" : "file";
    } catch {
      return null;
    }
  },
  async read(p) {
    if (key(p.replace(/\\/g, "/")) === agents) return `${BLOCK}\n`;
    if (adoptionText && key(p.replace(/\\/g, "/")) === adoptionKey) return adoptionText;
    return fs.readFileSync(p, "utf8");
  },
};
const inside = (p) => p !== null && (key(p) === key(root) || key(p).startsWith(key(root) + "/"));

const lines = fs.readFileSync(corpusPath, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
const counts = { pass: 0, ask: 0, refuse: 0, unreadable: 0 };
const times = [];
let stream = null;
let cwd = root;
let carried = {};
for (const [n, c] of lines.entries()) {
  if (c.stream !== stream) {
    stream = c.stream;
    cwd = root;
    carried = {};
  }
  const shell = c.tool === "PowerShell" ? "powershell" : "bash";
  const t0 = performance.now();
  const moves = /(^|[;&|({\s])(cd|pushd|chdir|set-location|sl|push-location)(\s|$)|\benv\s+(-[a-zA-Z]*C|--chdir)/i.test(c.command);
  const r = await judgeShell(c.command, shell, cwd, io, carried, moves && programs.length ? ["*"] : programs);
  const ms = performance.now() - t0;
  if (n >= 50) times.push(ms);
  counts[r.answer]++;
  const unread = r.answer === "ask" && /could not be read/.test(r.reason ?? "");
  if (unread) counts.unreadable++;
  if (show && r.answer !== "pass") console.log(`${r.answer}${unread ? " (unreadable)" : ""} ${r.rule}: ${c.command.replace(/\s+/g, " ").slice(0, 160)}`);
  cwd = inside(carried.end ?? null) ? carried.end : root;
}

times.sort((a, b) => a - b);
const mean = times.reduce((a, b) => a + b, 0) / (times.length || 1);
const p99 = times[Math.min(times.length - 1, Math.floor(times.length * 0.99))] ?? 0;
console.log(`commands: ${lines.length} · pass ${counts.pass} · ask ${counts.ask} (unreadable ${counts.unreadable}) · refuse ${counts.refuse}`);
console.log(`unreadable: ${((100 * counts.unreadable) / (lines.length || 1)).toFixed(2)}% · decision time after 50 warm-up calls: mean ${mean.toFixed(2)} ms, p99 ${p99.toFixed(2)} ms`);
