// The CI check of the mod is seen to fail on each mistake it exists for (TO-TST-2, TO-TST-3).
// It needs `claude` on the path, so it lives outside tests/hooks/*.test.mjs and runs in CI's mod job.
// Covers AE29 of docs/initiatives/hooks/spec.md.

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const PLUGIN = path.join(REPO, "plugins", "team-os");
const CHECK = path.join(REPO, "tests", "hooks", "check-mod.mjs");

/** A copy of the plugin, with one file changed by `seed`. */
function copyWith(seed) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "team-os-mod-"));
  const to = path.join(dir, "team-os");
  fs.cpSync(PLUGIN, to, { recursive: true });
  seed(to);
  return { to, dispose: () => fs.rmSync(dir, { recursive: true, force: true }) };
}

const check = (dir) => spawnSync(process.execPath, [CHECK, dir], { encoding: "utf8" });

const edit = (file, from, to) => {
  const t = fs.readFileSync(file, "utf8");
  assert.ok(t.includes(from), `the seed must apply to ${file}`);
  fs.writeFileSync(file, t.replace(from, to));
};

test("the real mod passes", () => {
  const r = check(PLUGIN);
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

const seeds = {
  "a registration without its .catch": (to) => edit(path.join(to, "hooks", "register.ts"), "}).catch(async ($, e, next) => {", "}); (async ($, e, next) => {"),
  "a module that does not parse": (to) => edit(path.join(to, "hooks", "register.ts"), "export const register", "export const register = {"),
  "a mod with no tests": (to) => fs.rmSync(path.join(to, "hooks", "guards.test.ts")),
  "a guard that starts a process": (to) => edit(path.join(to, "hooks", "register.ts"), "const cwd = await $.session.cwd()", "await $.process.run(['git', 'status'])\n    const cwd = await $.session.cwd()"),
};

for (const [name, seed] of Object.entries(seeds)) {
  test(`the check fails on ${name}`, () => {
    const c = copyWith(seed);
    try {
      const r = check(c.to);
      assert.equal(r.status, 1, `${name}: ${r.stdout}${r.stderr}`);
    } finally {
      c.dispose();
    }
  });
}
