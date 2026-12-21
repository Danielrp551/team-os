// What every run does: scopes and summaries, the output format, GitHub annotations, exit codes,
// the index, the queue, determinism, side effects, line endings, and the real repository.
// Covers AE1 to AE3, AE5, AE11, AE12 and the non-functional requirements of
// docs/initiatives/validator/spec.md.

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { makeTree, runCli, findingsOf, replace, withoutTime, fingerprint, githubEvent, REPO, TODAY } from "./helpers.mjs";
import { githubOutput, escapeData, escapeProperty } from "../../plugins/team-os/scripts/validate.mjs";

test("AE1: the clean fixture passes, naming its scopes and summarizing each", () => {
  const dir = makeTree();
  const r = runCli([dir, "--today", TODAY]);
  assert.equal(r.code, 0, r.stdout + r.stderr);
  const lines = r.stdout.trim().split("\n");
  assert.match(lines[0], /^team-os validator \S+ · scopes: standard \(plugin\/standard\), standard \(plugins\/acme-core\/standard\), plugin \(plugins\/acme-core\), links \(\d+ files\)$/);
  assert.ok(lines.includes("standard plugin/standard: 1 rules, 0 errors, 0 warnings"), r.stdout);
  assert.ok(lines.includes("standard plugins/acme-core/standard: 3 rules, 0 errors, 0 warnings"), r.stdout);
  assert.ok(lines.some((l) => /^links: \d+ files, 0 errors, 0 warnings$/.test(l)), r.stdout);
  assert.match(lines.at(-1), /^done: 0 errors, 0 warnings in \d+ ms$/);
});

test("AE2: a problem prints file:line, the severity, the check id and a message naming the rule", () => {
  const dir = makeTree({ seed: (d) => replace(d, "plugins/acme-core/standard/work.md", "- **Enforced by:** review", "- **Enforced by:** manual check") });
  const r = runCli([dir, "--today", TODAY]);
  assert.equal(r.code, 1);
  const line = r.stdout.split("\n").find((l) => l.includes("STD-08"));
  assert.equal(line, 'plugins/acme-core/standard/work.md:13: error STD-08 TO-WRK-1: "Enforced by" is not guard: <name>, hook: <name>, to build: <what> or review');
});

test("AE3: at most 10 annotations per severity, escaped, with every finding in the summary", () => {
  const make = (severity, i) => ({ severity, check: "STD-14", file: `docs/a,b:${i}.md`, line: i + 1, message: `50% broken\nlink ${i}` });
  const findings = [...Array.from({ length: 12 }, (_, i) => make("error", i)), ...Array.from({ length: 12 }, (_, i) => make("warning", i))];
  const gh = githubOutput(findings);
  assert.equal(gh.annotations.filter((l) => l.startsWith("::error ")).length, 10);
  assert.equal(gh.annotations.filter((l) => l.startsWith("::warning ")).length, 10);
  assert.equal(gh.annotations[0], "::error file=docs/a%2Cb%3A0.md,line=1,title=STD-14::50%25 broken%0Alink 0");
  assert.equal(gh.summary.split("\n").filter((l) => l.startsWith("- `")).length, 24);
  assert.equal(escapeData("a%\r\n"), "a%25%0D%0A");
  assert.equal(escapeProperty("a:b,c"), "a%3Ab%2Cc");
});

test("AE3: inside GitHub Actions, a run writes annotations and the job summary", () => {
  const dir = makeTree({ seed: (d) => replace(d, "README.md", "(plugin/standard/backend.md)", "(plugin/standard/frontend.md)") });
  const summary = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "team-os-summary-")), "summary.md");
  const r = runCli([dir, "--today", TODAY], githubEvent("workflow_dispatch", {}, { GITHUB_STEP_SUMMARY: summary }));
  assert.equal(r.code, 1);
  assert.match(r.stdout, /^::error file=README\.md,line=7,title=STD-14::/m);
  assert.match(fs.readFileSync(summary, "utf8"), /- `README\.md:7` error STD-14: /);
});

test("AE5: a broken run exits 2 with the reason", () => {
  const dir = makeTree();
  const cases = [
    [[dir, "--nope"], /unknown option --nope/],
    [[path.join(dir, "missing")], /is not a folder/],
    [[dir, "--today", "tomorrow"], /--today takes a date/],
    [[dir, "--format", "xml"], /--format takes text or json/],
  ];
  for (const [args, reason] of cases) {
    const r = runCli(args);
    assert.equal(r.code, 2, args.join(" "));
    assert.match(r.stderr, reason);
  }
  fs.writeFileSync(path.join(dir, ".claude-plugin", "marketplace.json"), "{ not json");
  const r = runCli([dir, "--today", TODAY]);
  assert.equal(r.code, 2);
  assert.match(r.stderr, /marketplace\.json cannot be parsed/);
});

test("AE11: the queue lists MUST rules enforced by review and by to build, without failing", () => {
  const dir = makeTree();
  const r = runCli([dir, "--today", TODAY]);
  assert.equal(r.code, 0);
  assert.match(r.stdout, /^queue plugins\/acme-core\/standard, MUST enforced by review \(1\): TO-WRK-1$/m);
  assert.match(r.stdout, /^queue plugins\/acme-core\/standard, MUST enforced by to build \(1\): TO-DCL-1$/m);
});

test("AE12: --write-index writes an index sorted by number, which the next run accepts", () => {
  const dir = makeTree({
    reindex: false,
    seed: (d) => {
      const w = path.join(d, "plugins", "acme-core", "standard", "work.md");
      const block = (n) => fs.readFileSync(w, "utf8").split("### TO-WRK-2")[1].replace(/^/, `### TO-WRK-${n}`);
      fs.appendFileSync(w, "\n" + block(10).trimEnd() + "\n\n" + block(9).trimEnd() + "\n");
      fs.rmSync(path.join(d, "plugins", "acme-core", "standard", "index.json"));
    },
  });
  assert.equal(runCli([dir, "--write-index", "--today", TODAY]).code, 0);
  const index = JSON.parse(fs.readFileSync(path.join(dir, "plugins", "acme-core", "standard", "index.json"), "utf8"));
  assert.deepEqual(index.rules.map((r) => r.id), ["TO-DCL-1", "TO-WRK-1", "TO-WRK-2", "TO-WRK-9", "TO-WRK-10"]);
  assert.equal(index.level, "core");
  assert.equal(index.prefix, "TO");
  assert.equal(runCli([dir, "--today", TODAY]).code, 0);
});

test("Determinism: two runs give the same output", () => {
  const dir = makeTree({ seed: (d) => replace(d, "README.md", "(plugin/standard/backend.md)", "(plugin/standard/frontend.md)") });
  const a = runCli([dir, "--today", TODAY]);
  const b = runCli([dir, "--today", TODAY]);
  assert.equal(withoutTime(a.stdout), withoutTime(b.stdout));
  const ja = runCli([dir, "--today", TODAY, "--format", "json"]);
  const jb = runCli([dir, "--today", TODAY, "--format", "json"]);
  assert.equal(ja.stdout, jb.stdout);
  assert.equal(JSON.parse(ja.stdout).findings[0].check, "STD-14");
});

test("Side effects: a run without --write-index changes no file", () => {
  const dir = makeTree({ seed: (d) => replace(d, "README.md", "(plugin/standard/backend.md)", "(plugin/standard/frontend.md)") });
  const before = fingerprint(dir);
  runCli([dir, "--today", TODAY]);
  runCli([dir, "--today", TODAY, "--format", "json"]);
  assert.equal(fingerprint(dir), before);
});

test("Portability: CRLF and LF copies give the same output", () => {
  const lf = makeTree();
  const crlf = makeTree({
    seed: (d) => {
      const walk = (rel) => {
        for (const e of fs.readdirSync(path.join(d, rel), { withFileTypes: true })) {
          if (e.name === ".git") continue;
          const r = path.join(rel, e.name);
          if (e.isDirectory()) walk(r);
          else if (e.name.endsWith(".md")) fs.writeFileSync(path.join(d, r), fs.readFileSync(path.join(d, r), "utf8").replace(/\r?\n/g, "\r\n"));
        }
      };
      walk("");
    },
  });
  const a = runCli([lf, "--today", TODAY, "--format", "json"]);
  const b = runCli([crlf, "--today", TODAY, "--format", "json"]);
  assert.equal(a.code, 0, a.stdout);
  assert.equal(b.stdout, a.stdout);
});

test("The real repository passes, in under 10 seconds", () => {
  const r = runCli([REPO]);
  assert.equal(r.code, 0, r.stdout + r.stderr);
  assert.deepEqual(findingsOf(r.stdout).filter((f) => f.severity === "error"), []);
  const ms = Number(r.stdout.match(/ in (\d+) ms$/m)[1]);
  assert.ok(ms < 10000, `took ${ms} ms`);
});
