// The validator's code stays pure, offline and dependency-free (ADR 0028).
// Each scanner is first seen to fail on a planted violation, then run on the real source.
// Covers the non-functional requirements of docs/initiatives/validator/spec.md.

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { REPO } from "./helpers.mjs";

const PLUGIN = path.join(REPO, "plugins", "team-os");

const importsOf = (text) => [...text.matchAll(/^\s*import\s[^"']*["']([^"']+)["']/gm)].map((m) => m[1]);

/** The reader imports only its own files. */
export function readerViolations(text) {
  return importsOf(text).filter((s) => !s.startsWith("./"));
}

/** Code imports only node: modules and relative files, and nothing that reaches the network. */
export function codeViolations(text) {
  const bad = importsOf(text).filter((s) => !s.startsWith("node:") && !s.startsWith("./") && !s.startsWith("../"));
  bad.push(...importsOf(text).filter((s) => ["node:http", "node:https", "node:net", "node:dns", "node:http2", "node:tls", "node:dgram"].includes(s)));
  if (/\bfetch\s*\(/.test(text)) bad.push("fetch(");
  return bad;
}

/** The mod reaches nothing outside the session: no process, network or write through $, no fetch (hooks spec). */
export function modViolations(text) {
  const bad = [...text.matchAll(/\$\.(process|http|model|agent|fs\.(?:write|remove|rename|copy))\b/g)].map((m) => `$.${m[1]}`);
  if (/\bfetch\s*\(/.test(text)) bad.push("fetch(");
  bad.push(...importsOf(text).filter((s) => s !== "claude-code" && s !== "claude-code/testing" && !s.startsWith("../lib/") && !s.startsWith("./")));
  return bad;
}

/** A package.json declares no dependency of any kind. */
export function packageViolations(json) {
  const p = JSON.parse(json);
  return ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"].filter((k) => p[k] && Object.keys(p[k]).length);
}

const filesIn = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? filesIn(path.join(dir, e.name)) : e.name.endsWith(".mjs") ? [path.join(dir, e.name)] : []));

test("the scanners catch planted violations", () => {
  assert.deepEqual(readerViolations('import fs from "node:fs";\nimport { x } from "./markdown.mjs";'), ["node:fs"]);
  assert.deepEqual(codeViolations('import y from "yaml";'), ["yaml"]);
  for (const mod of ["node:http", "node:https", "node:net", "node:dns"]) assert.deepEqual(codeViolations(`import x from "${mod}";`), [mod]);
  assert.deepEqual(codeViolations("const r = await fetch (url);"), ["fetch("]);
  assert.deepEqual(packageViolations('{"name":"x","dependencies":{"yaml":"2"}}'), ["dependencies"]);
  assert.deepEqual(packageViolations('{"name":"x","devDependencies":{}}'), []);
  assert.deepEqual(modViolations("await $.process.run(['git'])"), ["$.process"]);
  assert.deepEqual(modViolations("await $.fs.write(p, t)"), ["$.fs.write"]);
  assert.deepEqual(modViolations("import x from \"node:fs\";"), ["node:fs"]);
  assert.deepEqual(modViolations("await $.fs.read(p); import { judgeShell } from \"../lib/guards.mjs\";"), []);
});

test("the mod reaches nothing outside the session", () => {
  const dir = path.join(PLUGIN, "hooks");
  const files = fs.readdirSync(dir).filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f));
  assert.ok(files.length > 0, "the mod has a module");
  for (const f of files) assert.deepEqual(modViolations(fs.readFileSync(path.join(dir, f), "utf8")), [], f);
});

test("the reader imports nothing from node: or npm", () => {
  const files = filesIn(path.join(PLUGIN, "lib"));
  assert.ok(files.length > 0, "the reader has files");
  for (const f of files) assert.deepEqual(readerViolations(fs.readFileSync(f, "utf8")), [], f);
});

test("the validator imports only node: modules and its own files, and never the network", () => {
  const files = [...filesIn(path.join(PLUGIN, "lib")), ...filesIn(path.join(PLUGIN, "scripts"))];
  assert.ok(files.length > 2, "the validator has files");
  for (const f of files) assert.deepEqual(codeViolations(fs.readFileSync(f, "utf8")), [], f);
});

test("no package.json in the repository declares a dependency", () => {
  const found = ["package.json", path.join("plugins", "team-os", "package.json")].map((p) => path.join(REPO, p)).filter((p) => fs.existsSync(p));
  for (const p of found) assert.deepEqual(packageViolations(fs.readFileSync(p, "utf8")), [], p);
});
