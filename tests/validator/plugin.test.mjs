// The PLG checks (F2), and where the base of comparison comes from.
// Seeded cases assert the exact set of findings, then disappear without their check (TO-TST-2).
// Covers AE4, AE5, AE14 and AE15 of docs/initiatives/validator/spec.md.

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { makeTree, runCli, findingsOf, replace, edit, commitAll, gitIn, pushToUpstream, githubEvent, baseLine, TODAY } from "./helpers.mjs";
import { run, ALL_CHECKS } from "../../plugins/team-os/scripts/validate.mjs";
import { PLUGIN_ROOT_NOTE } from "../../plugins/team-os/scripts/checks/plugin.mjs";

const P = "plugins/acme-core";
const MANIFEST = `${P}/.claude-plugin/plugin.json`;
const CLOSE = `${P}/skills/close-work/SKILL.md`;
const CHECK = `${P}/skills/check-work/SKILL.md`;

const write = (dir, rel, text) => {
  fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  fs.writeFileSync(path.join(dir, rel), text);
};
const setVersion = (dir, v) => edit(dir, MANIFEST, (t) => t.replace(/"version": "[^"]*"/, `"version": "${v}"`));

/** A skill file with a given name, description, optional when_to_use and body length. */
function skill({ name, description, when = null, bodyLines = 2 }) {
  const fm = ["---", `name: ${name}`, `description: ${description}`];
  if (when !== null) fm.push(`when_to_use: ${when}`);
  fm.push("---");
  const body = Array.from({ length: bodyLines }, (_, i) => `Line ${i + 1}.`);
  return fm.join("\n") + "\n" + body.join("\n") + "\n";
}

/** Runs a seeded case: exact findings, the exit code, and the finding gone without its check. */
function expectCase(dir, check, expected, { code = 1, args = [], env = {} } = {}) {
  const r = runCli([dir, "--today", TODAY, ...args], env);
  assert.equal(r.code, code, r.stdout + r.stderr);
  const got = findingsOf(r.stdout).map((f) => [f.check, f.file, f.line]);
  assert.deepEqual(got, expected, r.stdout);
  if (check) {
    const without = run({ path: dir, format: "json", today: TODAY, writeIndex: false, base: args.includes("--base") ? args[args.indexOf("--base") + 1] : null }, ALL_CHECKS.filter((k) => k.id !== check), env);
    assert.equal(without.findings.filter((f) => f.check === check).length, 0, "without its check, the mistake is not reported");
  }
  return r;
}

// ---- Seeded skill and marketplace mistakes ----

test("the clean fixture's plugin passes with its two skills", () => {
  const r = expectCase(makeTree(), null, [], { code: 0 });
  assert.match(r.stdout, /^plugin plugins\/acme-core: version 1\.0\.0, 2 skills, 0 errors, 0 warnings$/m);
});

test("PLG-00: a marketplace with only a remote plugin", () => {
  const dir = makeTree({ seed: (d) => write(d, ".claude-plugin/marketplace.json", JSON.stringify({ name: "acme", owner: { name: "Acme" }, plugins: [{ name: "remote", source: { source: "github", repo: "acme-org/remote" } }] }, null, 2) + "\n") });
  expectCase(dir, "PLG-00", [["PLG-00", ".claude-plugin/marketplace.json", 1]]);
});

test("PLG-00: a local source that does not exist, next to a good one", () => {
  let line;
  const dir = makeTree({
    seed: (d) => {
      const m = { name: "acme", owner: { name: "Acme" }, plugins: [{ name: "acme-core", source: "./plugins/acme-core" }, { name: "ghost", source: "./plugins/ghost" }] };
      const text = JSON.stringify(m, null, 2) + "\n";
      line = text.slice(0, text.indexOf('"./plugins/ghost"')).split("\n").length;
      write(d, ".claude-plugin/marketplace.json", text);
    },
  });
  expectCase(dir, "PLG-00", [["PLG-00", ".claude-plugin/marketplace.json", line]]);
});

test("PLG-02: a skill name that differs from its folder", () => {
  const dir = makeTree({ seed: (d) => replace(d, CLOSE, "name: close-work", "name: close-the-work") });
  expectCase(dir, "PLG-02", [["PLG-02", CLOSE, 2]]);
});

test("PLG-03: a field outside the allowed list", () => {
  const dir = makeTree({ seed: (d) => replace(d, CLOSE, "license: MIT\n", "license: MIT\ndisable-model-invocation: true\n") });
  expectCase(dir, "PLG-03", [["PLG-03", CLOSE, 8]]);
});

test("PLG-04: description and when_to_use at 1,536 pass, and at 1,537 fail", () => {
  const ok = makeTree({ seed: (d) => write(d, CLOSE, skill({ name: "close-work", description: "d".repeat(1000), when: "w".repeat(536) })) });
  expectCase(ok, null, [], { code: 0 });
  const bad = makeTree({ seed: (d) => write(d, CLOSE, skill({ name: "close-work", description: "d".repeat(1000), when: "w".repeat(537) })) });
  expectCase(bad, "PLG-04", [["PLG-04", CLOSE, 3]]);
});

test("PLG-05: a body of 500 lines passes, and of 501 fails", () => {
  const ok = makeTree({ seed: (d) => write(d, CLOSE, skill({ name: "close-work", description: "Close work.", bodyLines: 500 })) });
  expectCase(ok, null, [], { code: 0 });
  const bad = makeTree({ seed: (d) => write(d, CLOSE, skill({ name: "close-work", description: "Close work.", bodyLines: 501 })) });
  expectCase(bad, "PLG-05", [["PLG-05", CLOSE, 5]]);
});

test("PLG-06: names of 64 characters pass; 65 characters, capitals and double hyphens fail", () => {
  const long = "a".repeat(64);
  const ok = makeTree({ seed: (d) => write(d, `${P}/skills/${long}/SKILL.md`, skill({ name: long, description: "Long." })) });
  expectCase(ok, null, [], { code: 0 });
  for (const name of ["a".repeat(65), "Tidy-Up", "tidy--up", "-tidy"]) {
    const dir = makeTree({ seed: (d) => write(d, `${P}/skills/${name}/SKILL.md`, skill({ name, description: "Bad name." })) });
    expectCase(dir, "PLG-06", [["PLG-06", `${P}/skills/${name}/SKILL.md`, 2]]);
  }
});

test("PLG-07: descriptions of 1,024 characters pass and of 1,025 fail, counting code points", () => {
  for (const unit of ["d", "😀"]) {
    const ok = makeTree({ seed: (d) => write(d, CLOSE, skill({ name: "close-work", description: unit.repeat(1024) })) });
    expectCase(ok, null, [], { code: 0 });
    const bad = makeTree({ seed: (d) => write(d, CLOSE, skill({ name: "close-work", description: unit.repeat(1025) })) });
    expectCase(bad, "PLG-07", [["PLG-07", CLOSE, 3]]);
  }
});

test("PLG-04 and PLG-07 together, on a description of 1,600 characters", () => {
  const dir = makeTree({ seed: (d) => write(d, CLOSE, skill({ name: "close-work", description: "d".repeat(1600) })) });
  expectCase(dir, null, [["PLG-04", CLOSE, 3], ["PLG-07", CLOSE, 3]]);
});

const plg08 = [
  ["no frontmatter", (t) => t.replace(/^---\n/, ""), 1],
  ["a frontmatter that never closes", (t) => t.replace("license: MIT\n---\n", "license: MIT\n"), 1],
  ["no name, which also skips PLG-02 and PLG-06", (t) => t.replace("name: close-work\n", ""), 1],
  ["no description, which also skips PLG-04 and PLG-07", (t) => t.replace(/^description: .*\n/m, ""), 1],
  ["a nested map, which PLG-03 does not also report", (t) => t.replace("license: MIT\n", "license: MIT\nhooks:\n  PreToolUse:\n    - matcher: Bash\n"), 10],
  ["a plain value holding ': '", (t) => t.replace("license: MIT", "license: MIT: or not"), 7],
];
for (const [name, change, line] of plg08) {
  test(`PLG-08: ${name}`, () => {
    const dir = makeTree({ seed: (d) => edit(d, CLOSE, change) });
    expectCase(dir, "PLG-08", [["PLG-08", CLOSE, line]]);
  });
}

// ---- PLG-01 and the base ----

/** A committed clean tree on main, ready to be changed against HEAD. */
function committed(seed) {
  const dir = makeTree({ seed });
  commitAll(dir, "base");
  return dir;
}
const touchSkill = (d) => edit(d, CLOSE, (t) => t + "\n3. Say what remains.\n");

// ---- PLG-09: a skill that names the plugin root says where it points (ADR 0034) ----

const ROOT = "${CLAUDE_PLUGIN_ROOT}";
const usesRoot = (d) => replace(d, CLOSE, "2. Attach the evidence.", `2. Attach the evidence, as ${ROOT}/standard/evidence.md says.`);

test("PLG-09: a SKILL.md that names the plugin root without the note", () => {
  const dir = makeTree({ seed: usesRoot });
  const r = expectCase(dir, "PLG-09", [["PLG-09", CLOSE, 10]]);
  assert.match(r.stdout, /two levels above the one that holds this file/, "the message carries the line to add");
});

test("PLG-09: only a reference names the plugin root, and the SKILL.md has no note", () => {
  const dir = makeTree({ seed: (d) => write(d, `${P}/skills/close-work/references/steps.md`, `# Steps\n\nRead ${ROOT}/standard/evidence.md first.\n`) });
  expectCase(dir, "PLG-09", [["PLG-09", CLOSE, 10]]);
});

test("PLG-09: only a script of the skill names the plugin root", () => {
  const dir = makeTree({ seed: (d) => write(d, `${P}/skills/close-work/scripts/run.sh`, `#!/bin/sh\nnode "${ROOT}/scripts/validate.mjs"\n`) });
  expectCase(dir, "PLG-09", [["PLG-09", CLOSE, 10]]);
});

test("PLG-09: the note in the SKILL.md covers the skill and its references", () => {
  const dir = makeTree({
    seed: (d) => {
      usesRoot(d);
      write(d, `${P}/skills/close-work/references/steps.md`, `# Steps\n\nRead ${ROOT}/standard/evidence.md first.\n`);
      replace(d, CLOSE, "An invented skill for the validator's tests.\n", `An invented skill for the validator's tests.\n\n${PLUGIN_ROOT_NOTE}\n`);
    },
  });
  expectCase(dir, null, [], { code: 0 });
});

test("PLG-09: the note is one line that names the variable and the folder two levels up", () => {
  assert.equal(PLUGIN_ROOT_NOTE.includes("\n"), false);
  assert.ok(PLUGIN_ROOT_NOTE.includes(ROOT));
  assert.match(PLUGIN_ROOT_NOTE, /two levels above the one that holds this file/);
});

test("PLG-01: a changed skill needs a higher version", () => {
  const cases = [
    ["no bump", () => {}, 1],
    ["a lower version", (d) => setVersion(d, "0.9.0"), 1],
    ["a pre-release of the same version, which is lower", (d) => setVersion(d, "1.0.0-rc.1"), 1],
    ["a bump", (d) => setVersion(d, "1.0.1"), 0],
    ["a bump with build metadata", (d) => setVersion(d, "1.1.0+build.7"), 0],
  ];
  for (const [name, version, code] of cases) {
    const dir = committed();
    touchSkill(dir);
    version(dir);
    const expected = code ? [["PLG-01", MANIFEST, 3]] : [];
    expectCase(dir, code ? "PLG-01" : null, expected, { code, args: ["--base", "HEAD"] });
    assert.ok(true, name);
  }
});

test("PLG-01: a version that is not semantic fails, with or without a base", () => {
  for (const v of ["1.0", "v1.0.1", "01.0.0"]) {
    const dir = makeTree({ seed: (d) => setVersion(d, v) });
    expectCase(dir, "PLG-01", [["PLG-01", MANIFEST, 3]]);
  }
});

test("PLG-01: deleted, untracked and manifest-only changes count; changes outside the plugin do not", () => {
  const counted = [
    (d) => fs.rmSync(path.join(d, CHECK)),
    (d) => write(d, `${P}/skills/close-work/references/notes.md`, "# Notes\n"),
    (d) => replace(d, MANIFEST, "A fixture for", "Still a fixture for"),
  ];
  for (const change of counted) {
    const dir = committed();
    change(dir);
    expectCase(dir, "PLG-01", [["PLG-01", MANIFEST, 3]], { args: ["--base", "HEAD"] });
  }
  const outside = committed();
  edit(outside, "README.md", (t) => t + "\nMore.\n");
  expectCase(outside, null, [], { code: 0, args: ["--base", "HEAD"] });
});

test("PLG-01: only the changed plugin of two needs a bump, and a new plugin is not compared", () => {
  const second = (d) => {
    write(d, "plugins/acme-extra/.claude-plugin/plugin.json", JSON.stringify({ name: "acme-extra", version: "2.0.0", description: "Extra." }, null, 2) + "\n");
    edit(d, ".claude-plugin/marketplace.json", (t) => t.replace('"plugins": [', '"plugins": [\n    { "name": "acme-extra", "source": "./plugins/acme-extra" },'));
  };
  const dir = committed(second);
  write(dir, "plugins/acme-extra/notes.md", "# Notes\n");
  expectCase(dir, "PLG-01", [["PLG-01", "plugins/acme-extra/.claude-plugin/plugin.json", 3]], { args: ["--base", "HEAD"] });

  const fresh = committed();
  second(fresh);
  expectCase(fresh, null, [], { code: 0, args: ["--base", "HEAD"] });
});

test("PLG-01: --base main from a branch behind main ignores main's newer commits", () => {
  const dir = committed();
  gitIn(dir, "checkout", "-q", "-b", "feature");
  gitIn(dir, "checkout", "-q", "main");
  touchSkill(dir);
  setVersion(dir, "1.0.1");
  commitAll(dir, "main moves on");
  gitIn(dir, "checkout", "-q", "feature");
  edit(dir, "README.md", (t) => t + "\nFeature work.\n");
  commitAll(dir, "feature");
  expectCase(dir, null, [], { code: 0, args: ["--base", "main"] });
});

test("AE5: a --base that git cannot resolve exits 2", () => {
  const dir = committed();
  const r = runCli([dir, "--base", "no-such-ref"]);
  assert.equal(r.code, 2);
  assert.match(r.stderr, /--base no-such-ref: git cannot resolve it/);
});

test("No base: the run passes and says PLG-01 was skipped", () => {
  const r = runCli([makeTree(), "--today", TODAY]);
  assert.equal(r.code, 0);
  assert.match(baseLine(r.stdout), /^base: none \(no base: .*\); PLG-01(, [A-Z]+-\d+)* skipped$/);
});

// ---- pre-commit ----

test("pre-commit: a staged change counts, an unstaged one does not", () => {
  const dir = committed();
  touchSkill(dir);
  expectCase(dir, null, [], { code: 0, env: { PRE_COMMIT: "1" } });
  gitIn(dir, "add", CLOSE);
  const r = expectCase(dir, "PLG-01", [["PLG-01", MANIFEST, 3]], { env: { PRE_COMMIT: "1" } });
  assert.match(baseLine(r.stdout), /pre-commit, against HEAD/);
});

test("pre-commit: after a bump that is not pushed yet, an amend is not flagged again", () => {
  const dir = committed();
  pushToUpstream(dir);
  touchSkill(dir);
  setVersion(dir, "1.0.1");
  commitAll(dir, "bump");
  edit(dir, CHECK, (t) => t + "\nMore.\n");
  gitIn(dir, "add", CHECK);
  const r = expectCase(dir, null, [], { code: 0, env: { PRE_COMMIT: "1" } });
  assert.match(baseLine(r.stdout), /^base: published\/main \(\w{7}, pre-commit, against what was pushed\)$/);
});

test("pre-commit: the first commit has no base", () => {
  const r = runCli([makeTree(), "--today", TODAY], { PRE_COMMIT: "1" });
  assert.equal(r.code, 0);
  assert.match(baseLine(r.stdout), /first commit/);
});

test("pre-commit wins over GitHub Actions", () => {
  const dir = committed();
  const r = runCli([dir, "--today", TODAY], { PRE_COMMIT: "1", GITHUB_ACTIONS: "true", GITHUB_EVENT_PATH: path.join(dir, "no-such-event.json") });
  assert.equal(r.code, 0, r.stderr);
  assert.match(baseLine(r.stdout), /pre-commit/);
});

// ---- GitHub events ----

test("GitHub: the base of a pull request, and of a push", () => {
  const dir = committed();
  const base = gitIn(dir, "rev-parse", "HEAD");
  touchSkill(dir);
  commitAll(dir, "change without a bump");
  const pr = expectCase(dir, "PLG-01", [["PLG-01", MANIFEST, 3]], { env: githubEvent("pull_request", { pull_request: { base: { sha: base } } }) });
  assert.match(baseLine(pr.stdout), /pull_request, its base/);
  const push = expectCase(dir, "PLG-01", [["PLG-01", MANIFEST, 3]], { env: githubEvent("push", { ref: "refs/heads/main", before: base, repository: { default_branch: "main" } }) });
  assert.match(baseLine(push.stdout), /push, the commit before it/);
});

test("GitHub: a push of a new branch, or with an unknown before, falls back to the default branch", () => {
  const dir = committed();
  gitIn(dir, "update-ref", "refs/remotes/origin/main", "HEAD");
  touchSkill(dir);
  commitAll(dir, "change without a bump");
  for (const before of ["0".repeat(40), "1234567".repeat(5) + "12345"]) {
    const r = expectCase(dir, "PLG-01", [["PLG-01", MANIFEST, 3]], { env: githubEvent("push", { ref: "refs/heads/feature", before, repository: { default_branch: "main" } }) });
    assert.match(baseLine(r.stdout), /^base: origin\/main /);
  }
});

test("GitHub: a tag push and workflow_dispatch skip, naming why", () => {
  const dir = committed();
  const tag = runCli([dir, "--today", TODAY], githubEvent("push", { ref: "refs/tags/v1", before: "0".repeat(40), repository: { default_branch: "main" } }, { GITHUB_REF: "refs/tags/v1" }));
  assert.equal(tag.code, 0, tag.stderr);
  assert.match(baseLine(tag.stdout), /a tag push has no base/);
  const dispatch = runCli([dir, "--today", TODAY], githubEvent("workflow_dispatch", {}));
  assert.equal(dispatch.code, 0, dispatch.stderr);
  assert.match(baseLine(dispatch.stdout), /the workflow_dispatch event has no base/);
});

test("GitHub: a base that is not in the clone, or an unreadable event, exits 2", () => {
  const dir = committed();
  const missing = runCli([dir, "--today", TODAY], githubEvent("pull_request", { pull_request: { base: { sha: "abcdef0".repeat(5) + "abcde" } } }));
  assert.equal(missing.code, 2);
  assert.match(missing.stderr, /fetch-depth: 0/);
  const env = githubEvent("push", {});
  fs.writeFileSync(env.GITHUB_EVENT_PATH, "{ not json");
  const broken = runCli([dir, "--today", TODAY], env);
  assert.equal(broken.code, 2);
  assert.match(broken.stderr, /event file cannot be read/);
});

test("JSON carries the base and the plugin summary, and two runs match", () => {
  const dir = committed();
  touchSkill(dir);
  const a = runCli([dir, "--today", TODAY, "--format", "json", "--base", "HEAD"]);
  const b = runCli([dir, "--today", TODAY, "--format", "json", "--base", "HEAD"]);
  assert.equal(a.stdout, b.stdout);
  const report = JSON.parse(a.stdout);
  assert.equal(report.base.ref, "HEAD");
  assert.equal(report.base.how, "--base");
  assert.deepEqual(report.summary.scopes.find((s) => s.scope === "plugin"), { scope: "plugin", path: P, version: "1.0.0", skills: 2, errors: 1, warnings: 0 });
});
