// The frontmatter reader and semantic version comparison, in process.
// Covers AE14 and AE15 of docs/initiatives/validator/spec.md.

import { test } from "node:test";
import assert from "node:assert/strict";
import { parseFrontmatter } from "../../plugins/team-os/lib/frontmatter.mjs";
import { parseSemver, compareSemver } from "../../plugins/team-os/scripts/checks/plugin.mjs";

const fm = (lines, body = "Body.\n") => `---\n${lines.join("\n")}\n---\n${body}`;
const value = (r, key) => r.fields.get(key).value;

test("reads every supported form", () => {
  const r = parseFrontmatter(
    fm([
      "# a comment",
      "plain: Just a value, with commas",
      'double: "Say \\"hi\\"\\nthen go: here"',
      "single: 'It''s fine: really'",
      "literal: |",
      "  one",
      "  two",
      "literalStrip: |-",
      "  one",
      "folded: >",
      "  one",
      "  two",
      "",
      "  three",
      "foldedStrip: >-",
      "  a",
      "  b",
      "list:",
      "  - Read",
      '  - "Grep"',
      "inline: [Read, 'Glob', \"Bash\"]",
      "empty:",
      "map:",
      "  owner: acme",
      '  version: "1"',
      "continued: a plain value",
      "  that continues",
    ]),
  );
  assert.equal(r.ok, true, r.reason);
  assert.equal(value(r, "plain"), "Just a value, with commas");
  assert.equal(value(r, "double"), 'Say "hi"\nthen go: here');
  assert.equal(value(r, "single"), "It's fine: really");
  assert.equal(value(r, "literal"), "one\ntwo\n");
  assert.equal(value(r, "literalStrip"), "one");
  assert.equal(value(r, "folded"), "one two\nthree\n");
  assert.equal(value(r, "foldedStrip"), "a b");
  assert.deepEqual(value(r, "list"), ["Read", "Grep"]);
  assert.deepEqual(value(r, "inline"), ["Read", "Glob", "Bash"]);
  assert.equal(value(r, "empty"), "");
  assert.deepEqual(value(r, "map"), { owner: "acme", version: "1" });
  assert.equal(value(r, "continued"), "a plain value that continues");
  assert.equal(r.fields.get("plain").line, 3);
  assert.equal(r.fields.get("list").line, 19);
});

test("knows where the body starts and how long it is", () => {
  const r = parseFrontmatter("---\nname: x\n---\nA\nB\n");
  assert.equal(r.bodyStart, 4);
  assert.equal(r.bodyLines, 2);
  const crlf = parseFrontmatter("---\r\nname: x\r\n---\r\nA\r\n");
  assert.equal(crlf.ok, true);
  assert.equal(crlf.bodyLines, 1);
  assert.equal(value(crlf, "name"), "x");
});

test("rejects what it does not read, with the line and the reason", () => {
  const cases = [
    ["no frontmatter", "name: x\n", 1, /does not start/],
    ["never closes", "---\nname: x\n", 1, /never closes/],
    ["a tab in indentation", fm(["list:", "\t- a"]), 3, /tabs/],
    ["an anchor", fm(["name: &a x"]), 2, /anchors/],
    ["an alias", fm(["name: *a"]), 2, /anchors/],
    ["a tag", fm(["name: !!str x"]), 2, /tags/],
    ["a plain value with ': '", fm(["description: Use it: always"]), 2, /": "/],
    ["a plain value with ' #'", fm(["description: Use it #now"]), 2, /" #"/],
    ["a repeated key", fm(["name: a", "name: b"]), 3, /repeated/],
    ["a nested map", fm(["hooks:", "  PreToolUse:", "    - matcher: Bash"]), 4, /deeper/],
    ["a map whose value is empty", fm(["metadata:", "  owner:"]), 3, /deeper/],
    ["a list of maps", fm(["items:", "  - key: value"]), 3, /deeper/],
    ["an inline map", fm(["metadata: {owner: acme}"]), 2, /inline maps/],
    ["an unclosed quote", fm(['name: "x']), 2, /close/],
    ["an indented line with no key", fm(["  orphan: x"]), 2, /no key/],
  ];
  for (const [name, text, line, reason] of cases) {
    const r = parseFrontmatter(text);
    assert.equal(r.ok, false, name);
    assert.equal(r.line, line, `${name}: ${r.reason}`);
    assert.match(r.reason, reason, name);
  }
});

test("reads every real skill of the core", async () => {
  const fs = await import("node:fs");
  const path = await import("node:path");
  const { REPO } = await import("./helpers.mjs");
  const dir = path.join(REPO, "plugins", "team-os", "skills");
  const names = fs.readdirSync(dir);
  assert.ok(names.length >= 8);
  for (const n of names) {
    const r = parseFrontmatter(fs.readFileSync(path.join(dir, n, "SKILL.md"), "utf8"));
    assert.equal(r.ok, true, `${n}: ${r.reason}`);
    assert.equal(value(r, "name"), n);
  }
});

test("semantic versions follow semver 2.0.0", () => {
  const ordered = ["1.0.0-alpha", "1.0.0-alpha.1", "1.0.0-alpha.beta", "1.0.0-beta", "1.0.0-beta.2", "1.0.0-beta.11", "1.0.0-rc.1", "1.0.0", "1.0.1", "1.1.0", "2.0.0"];
  for (let i = 0; i < ordered.length - 1; i++) {
    assert.ok(compareSemver(ordered[i], ordered[i + 1]) < 0, `${ordered[i]} < ${ordered[i + 1]}`);
    assert.ok(compareSemver(ordered[i + 1], ordered[i]) > 0, `${ordered[i + 1]} > ${ordered[i]}`);
  }
  assert.equal(compareSemver("1.0.0+build.1", "1.0.0+build.2"), 0);
  assert.equal(compareSemver("0.0.22", "0.0.22"), 0);
  for (const bad of ["1.0", "v1.0.0", "01.0.0", "1.0.0-01", "1.0.0-", "", null]) assert.equal(parseSemver(bad), null, String(bad));
});
