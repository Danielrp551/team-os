#!/usr/bin/env node
// CI's check of the team-os mod. It fails when the mod would let a call through on a failure, when its
// module does not load, when it calls something a guard must not call, or when the check found nothing
// to check (TO-TST-3). It needs `claude` on the path.
//
//   node tests/hooks/check-mod.mjs <plugin folder>
//
// See docs/initiatives/hooks/phases/F1-skeleton/PLAN.md.

import { spawnSync } from "node:child_process";

const dir = process.argv[2];
if (!dir) {
  console.error("usage: node tests/hooks/check-mod.mjs <plugin folder>");
  process.exit(2);
}

/** What a guard must never call: the network, a process, or a write (the spec's non-functional requirements). */
const FORBIDDEN = /\$\.(process|http|model|agent|fs\.(write|remove|rename|copy))\b/;
const EXPECTED = "tool.check{tool=Bash|PowerShell}";

const run = (args) => {
  let r = spawnSync("claude", args, { encoding: "utf8" });
  if (r.error && r.error.code === "ENOENT" && process.platform === "win32") {
    // npm installs claude as claude.cmd on Windows, which Node starts only through a shell
    const line = ["claude", ...args].map((a) => `"${String(a).replace(/"/g, "")}"`).join(" ");
    r = spawnSync(line, { encoding: "utf8", shell: true });
  }
  if (r.error) return { status: null, out: `claude could not be started: ${r.error.message}` };
  return { status: r.status, out: `${r.stdout ?? ""}\n${r.stderr ?? ""}` };
};

const problems = [];
const v = run(["plugin", "validate", dir]);
const lines = v.out.split(/\r?\n/);
const hooks = lines.filter((l) => /\.(ts|tsx|js|mjs) hooks: /.test(l));
const withCatch = lines.filter((l) => /gating hook with \.catch:/.test(l));
const withoutCatch = lines.filter((l) => /gating hook without \.catch:/.test(l));
const calls = lines.filter((l) => /\.(ts|tsx|js|mjs) calls: /.test(l));
if (v.status !== 0) problems.push(`claude plugin validate exited ${v.status}`);
if (/does not parse|did not load|not loaded/i.test(v.out)) problems.push("the hooks module does not load");
if (!hooks.some((l) => l.includes(EXPECTED))) problems.push(`no registration ${EXPECTED} was found: the check would pass on nothing`);
if (!withCatch.length) problems.push("no gating hook with a .catch was found");
for (const l of withoutCatch) problems.push(`a gating hook has no .catch: ${l.trim()}`);
if (!calls.length) problems.push("validate listed no calls: the check would pass on nothing");
for (const l of calls) if (FORBIDDEN.test(l)) problems.push(`a guard calls something it must not: ${l.trim()}`);

const t = run(["plugin", "test", dir]);
const passed = Number((/(\d+) pass/.exec(t.out) ?? [])[1] ?? 0);
const failed = Number((/(\d+) fail/.exec(t.out) ?? [])[1] ?? 0);
if (t.status !== 0) problems.push(`claude plugin test exited ${t.status}`);
if (passed < 1) problems.push("claude plugin test ran no test: the check would pass on nothing");
if (failed > 0) {
  problems.push(`${failed} test(s) of the mod failed`);
  for (const l of t.out.split(/\r?\n/).filter((x) => /^\(fail\)|error:|Error:|expected|received/i.test(x.trim())).slice(0, 30)) console.error(`  ${l.trim()}`);
}

console.log(`registrations: ${hooks.map((l) => l.trim()).join(" · ") || "none"}`);
console.log(`gating hooks with .catch: ${withCatch.length}, without: ${withoutCatch.length}`);
console.log(`tests of the mod: ${passed} passed, ${failed} failed`);
if (problems.length) {
  for (const p of problems) console.error(`error: ${p}`);
  process.exit(1);
}
console.log("the mod check passed");
