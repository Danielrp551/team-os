# F1 · standard · Plan

## Scope

- **In:**
  - the reader for markdown and rule blocks;
  - the runner, with its options, output formats, severity and exit codes;
  - the checks STD-00 to STD-15;
  - `index.json` for each standard folder;
  - this repository's CI, on Linux and Windows, and a local pre-commit hook.

  It covers AE1 to AE13.
- **Out:**
  - `--base`, which F2 adds;
  - the company prefix from `adoption.json`, which F5 adds to STD-12;
  - the root `package.json`, `.pre-commit-hooks.yaml` and the reusable workflow for company repositories, which F5 adds;
  - reference-style links (`[text][ref]`); only inline links are checked.
- **Also fixes:**
  - `rule-format.md` documents `guard <name>` and `hook <name>`, while every rule writes `guard: <name>`. The document is aligned with the rules, as an editorial change, and the validator accepts only the colon form.
  - The section "What the validator checks" in `rule-format.md` says which checks exist.
- **Visible result:**
  - CI shows "87 rules, 0 errors" on Linux and on Windows.
  - Each seeded mistake fails the tests under its own check id.
  - The checker in the maintainer's scratchpad is retired.

## Assumptions checked

| Assumption | How it was checked | Holds |
|---|---|---|
| Fields can span several lines | `code.md` line 102: `Enforced by:` holds a nested list | yes. A field runs until the next top-level `- **Field:**` line |
| `Enforced by` values in the tree | `grep` over the standard: 44 `review`, 39 `to build:`, 4 `guard:` | yes, all in the colon form |
| Example rule blocks appear inside fenced code in `rule-format.md` | Reading the file | yes. The reader skips fenced code |
| Files have CRLF line endings on Windows | `git config core.autocrlf` is `true` on the maintainer's laptop | yes. The reader normalizes line endings first |
| Node version | `node --version`: 24.16.0 locally | yes. CI runs 22 and 24 |
| No tombstone or `Varies` exists yet | `grep` over the standard: only the examples in `rule-format.md` | yes. STD-10 and STD-11 are tested on fixtures only |
| Lowercase "may" appears in rule prose | `declarations.md` and `security.md` | yes. STD-05 checks only must, should and shall, as the old checker did |
| Every link in the repository resolves today | The old checker walks every markdown file, templates included, and passed on the last commit | yes |

## Design for this phase

### What the runner reads

- **The files.** `git ls-files --cached --others --exclude-standard` when the path is a git repository, so ignored files such as `CLAUDE.local.md` are left out. Otherwise, a walk of the tree that skips `.git` and `node_modules`.
- **The scopes:**
  - **standard:** found by location: `plugins/*/standard/` when `.claude-plugin/marketplace.json` exists at the root, and `plugin/standard/` in an instance. A location that exists but holds no area file fails as STD-00.
  - **links:** every markdown file of a repository that holds a marketplace (the core or an instance), and the standard folder elsewhere.

  Only scopes that have checks in this version are named.
- **The core rules for severity and for `Varies`:**
  - when the repository is the core (its standard has level `core`), they come from the parsed blocks;
  - otherwise, from the `index.json` shipped next to the validator.

### What a rule is

- **An area file** is a markdown file in a standard folder that has a `Level:` line outside fenced code, or a rule heading.
- **Its header** has the line `Level: <core|company|project> · Prefix: <PREFIX> · Owner: <…>` and the BCP 14 sentence of `rule-format.md`, compared with whitespace collapsed.
- **A rule heading** is a `### ` heading outside fenced code that contains ` · `. Other `###` headings are not rules.
- **An id** is `<PREFIX>-<AREA>-<n>`: the prefix in capitals and digits, the area in capitals, and `n` a positive integer with no leading zero. Its prefix must equal the header's.
- **A field** starts at a top-level `- **Name:**` line and runs until the next one. A field with no text and no continuation lines is missing.
- **The required fields** are Rule, Why, Strength with State on the same line, Enforced by, Applies to, Debt, Exceptions and History. Varies is optional.
- **A tombstone** is a rule heading whose title is exactly `Retired`. It needs a `- **Retired:** YYYY-MM-DD` line and nothing else.

### The checks, precisely

| Id | Fires when |
|---|---|
| STD-00 | A standard location exists and holds no area file |
| STD-01 | An area file lacks the `Level:` line, names a level other than core, company or project, or lacks the BCP 14 sentence |
| STD-02 | A rule lacks a required field, or has one empty |
| STD-03 | A rule heading's id breaks the grammar, or its prefix differs from the header's |
| STD-04 | Two blocks in the same standard folder share an id |
| STD-05 | `must`, `should` or `shall` in lowercase, as whole words, in a rule block, outside bold, inline code, `"…"` and `«…»` quotes, and link targets |
| STD-06 | Strength SHOULD with state `block` |
| STD-07 | State `block` with no `(since YYYY-MM-DD)`, or any `since` date that is malformed or later than today |
| STD-08 | `Enforced by` is not `guard: <name>`, `hook: <name>`, `to build: <what>` or `review`. A colon followed by nothing, on the line and below it, counts as no name |
| STD-09 | State `block` with `Enforced by` set to `to build:` or `review` |
| STD-10 | A tombstone without a dated `Retired:` line |
| STD-11 | A `Varies` in a core rule; or a `Varies` that names an id of the same or a lower level; or a `TO-` id that does not exist in the core rules |
| STD-12 | A non-core area file with prefix `TO`; or two area files of different levels with the same prefix |
| STD-13 | `index.json` is missing from a standard folder, or its content differs from the one generated |
| STD-14 | An inline link outside fenced code points to a file or folder that does not exist, compared case-sensitively. `http`, `https` and `mailto` targets are skipped, and a query string is ignored. Absolute links to the repository's own files on GitHub are resolved locally from the `origin` remote. Without a remote they are skipped, and the run says so |
| STD-15 | A link's anchor does not match a heading of a markdown target, including GitHub's `-1`, `-2` suffixes for repeated headings. Anchors on other files are not checked |

**Severity.** Every STD check protects a contract and is an error, except STD-12, which takes the state of TO-DCL-1 from the core rules.

### What the checks receive and return

- **A check** is `{ id, scope, criterion, severityFrom, run(context) }`. `severityFrom` is `"contract"` or a rule id.
- **The context** holds:
  - `root`;
  - `files`: the paths the runner enumerated;
  - `text(path)`: a file's text, with line endings normalized;
  - `standards`: each folder with its area files, headers, blocks and tombstones, parsed once;
  - `coreRules`: a map from id to rule;
  - `remote`: the repository's GitHub slug, or nothing;
  - `today`.
- **A check returns findings:** `{ check, file, line, message, rule }`. The runner adds the severity, sorts them by file, line and check id, and prints them.

F2 to F5 use the same shape.

### `index.json`

```json
{
  "schema": 1,
  "level": "core",
  "prefix": "TO",
  "rules": [
    { "id": "TO-ARC-1", "title": "…", "file": "architecture.md", "area": "ARC",
      "strength": "MUST", "state": "warn", "since": "2026-12-21",
      "enforcedBy": "review", "appliesTo": "…" }
  ],
  "retired": [ { "id": "…", "title": "Retired", "file": "…", "retired": "YYYY-MM-DD" } ]
}
```

- `area` comes from the id, and `enforcedBy` is the kind.
- The rules are sorted by prefix, area, then number as a number.
- Two-space indentation and a final newline.
- STD-13 compares parsed JSON, so formatting alone is no difference.
- `--write-index` writes the file and then validates, so the index it just wrote passes.

### Output

- **The first line:** `team-os validator <version> · scopes: standard (plugins/team-os/standard), links`.
- **One line per problem:** `file:line: error|warning <check id> message`, with paths relative to the checked folder and forward slashes. The spec and the design are updated to show the severity word.
- **One summary line per scope:** `standard plugins/team-os/standard: 87 rules, 0 errors, 0 warnings`.
- **The queue of guards to build:** two lines of ids, one for `review` and one for `to build`.
- **The last line:** `done: <n> errors, <n> warnings in <ms> ms`. Tests strip the time before comparing outputs.
- **With `GITHUB_ACTIONS=true`:**
  - the first 10 errors and the first 10 warnings as `::error` and `::warning` commands, escaped as `@actions/core` does;
  - the full list appended to the file in `GITHUB_STEP_SUMMARY`, when set.
- **`--format json`:** `{ version, scopes, findings, summary, queue }`, with no time, so it is deterministic.
- **Exit codes:**
  - 0 with no errors;
  - 1 with errors;
  - 2 for an unknown option, a path that does not exist, or input that cannot be parsed, such as a malformed `marketplace.json`.

  Every exception thrown during the run is caught at the top and exits 2.

## Changes by file

| File | Change |
|---|---|
| `plugins/team-os/lib/markdown.mjs` | New: line-ending normalization, fenced-code ranges, headings, GitHub anchors with suffixes, inline links with their line |
| `plugins/team-os/lib/rules.mjs` | New: area header, rule headings, fields, blocks, tombstones, the index |
| `plugins/team-os/scripts/checks/standard.mjs` | New: STD-00 to STD-15 in the shape above |
| `plugins/team-os/scripts/validate.mjs` | New: options, files, scopes, context, severity, sorting, the three outputs, exit codes. It exports `run(options, checks)` for in-process tests |
| `plugins/team-os/standard/index.json` | New: generated with `--write-index` |
| `plugins/team-os/standard/rule-format.md` | Editorial: `guard: <name>` and `hook: <name>`; which checks exist |
| `plugins/team-os/scripts/README.md` | What the scripts are, and how to run the validator |
| `plugins/team-os/.claude-plugin/plugin.json` | Version 0.0.22 |
| `tests/validator/fixtures/core/` | New: a clean core-like tree. It has a marketplace, a core standard with two area files and its index, and one company-level area file for STD-11 and STD-12 |
| `tests/validator/helpers.mjs` | New: copy the fixture to a temporary folder, `git init` it with an `origin` remote, seed a mutation, regenerate the index, run the validator |
| `tests/validator/*.test.mjs` | New: the tests below |
| `.github/workflows/validate.yml` | A `validator` job: Node 22 and 24 on `ubuntu-latest`, Node 22 on `windows-latest`, with the full history. It runs the tests, then the validator on the repository |
| `.pre-commit-config.yaml` | A local hook that runs the validator |
| `docs/initiatives/validator/spec.md`, `design.md` | The severity word in the output line |
| `STATUS.md`, `CHANGELOG.md` | The phase, and version 0.0.22 |

## Tests

**A seeded test:**
1. Copies the clean fixture.
2. Seeds one mistake.
3. Regenerates the index, except in the STD-13 tests.
4. Runs the validator as a separate process.
5. Asserts the exit code, the **exact set** of check ids, and the file, line and rule id of the finding.

The clean fixture must pass first.

| Test | Covers | Kind |
|---|---|---|
| The clean fixture passes, with the scopes and one summary line per scope | AE1 | new |
| The real repository passes with 0 errors, and its reported time is under 10 seconds | AE1, speed | characterization |
| A seeded problem prints `file:line: error <id>` with the rule id in the message, and exits 1 | AE2 | new |
| The GitHub formatter, given 12 errors and 12 warnings: 10 of each as commands, with file and line, special characters escaped, and all 24 in the summary file | AE3 | new, in process |
| One end-to-end run with `GITHUB_ACTIONS=true` writes annotations and the summary | AE3 | new |
| A standard folder with no area file fails as STD-00 | AE4 | new |
| An unknown option, a path that does not exist, and a malformed `marketplace.json` exit 2 with the reason | AE5 | new |
| A prefix collision is a warning with exit 0 while TO-DCL-1 is in `warn`, and an error with exit 1 when the fixture puts it in `block` | AE6 | new |
| One seeded test for each of STD-01 to STD-11, STD-14 and STD-15, with every case the table above names | AE7 to AE10, AE13 | new |
| STD-13: a stale index, and a missing one | AE12 | new |
| A `since` date later than `--today` fails STD-07; the same date with an earlier `--today` passes | AE8, `--today` | new |
| The queue lists `review` and `to build` MUST rules in two groups, and does not fail | AE11 | new |
| `--write-index` writes a sorted index that a second run accepts | AE12 | new |
| Each seeded case, run in process without its check, no longer reports that id: each test is seen to fail when its check is gone | TO-TST-2 | new, in process |
| The source scanner rejects a planted `node:` import in the reader, a planted `node:http`, `node:https`, `node:net`, `node:dns` or `fetch(`, and a planted dependency in a `package.json`; then it passes on the real source | NFR: pure reader, network, dependencies | new |
| Two runs print the same output once the time is stripped, and the JSON output is identical | NFR: determinism | new |
| A run leaves every file's hash in the folder unchanged | NFR: side effects | new |
| CRLF and LF copies of the fixture give the same output | NFR: portability | new |

## Risks

| Risk | Mitigation |
|---|---|
| A real rule the old checker accepted fails the new one | The real-repository test runs before CI is switched over |
| The anchor slug differs from GitHub's for some heading | The slug is the one the old checker used, which resolved every anchor in this repository. It is tested on headings with `·`, accents, backticks and repeats |
| Windows is case-insensitive, so a link with the wrong case passes there and fails on Linux | STD-14 compares names case-sensitively against the folder listing |
| Windows paths leak backslashes into the output | Paths are converted to forward slashes in one place, and the Windows job runs the whole suite |
| The suite is slow, because each test spawns a process | The fixture is small. If the suite passes 60 seconds, seeded tests move in process, and only the end-to-end ones spawn |
| The fixtures' own links are checked when the validator runs on the real repository | The fixtures hold only links that resolve inside them |

## Independent review of this plan (2026-12-21, read-only)

| Finding | What changed |
|---|---|
| Seeded tests asserted only the exit code and the id, and a mutation also staled the index, so an over-firing check would pass | Tests assert the exact set of ids, the file, the line and the rule id, and regenerate the index after seeding |
| The output had no summary line per scope, and its format differed from the spec | One summary line per scope. The severity word goes into the line, and the spec and design are updated |
| AE3 did not count warnings separately, nor check file and line | An in-process formatter test with 12 errors and 12 warnings |
| The elapsed time and absolute paths would break the determinism and CRLF tests | Paths are relative, the time is stripped in text, and JSON has no time |
| A "forced crash" had no mechanism, and an unresolvable base belongs to F2 | A malformed `marketplace.json` exercises the catch-all |
| Purity, network and dependency tests were never seen to fail, `package.json` was not checked, and Node 24 was not tested | A source scanner tested on planted violations; a `package.json` check; Node 24 in CI |
| Removing each check from the registry was a manual step | An in-process test per seeded case |
| Rule headings, area files, required fields, the normative words, dates, enforcer values, tombstones, higher-level ids, collisions and link cases were not defined precisely | The definitions and the check table above |
| Standard detection was circular, and file enumeration was undefined | Detection by location; enumeration through `git ls-files`, or a walk outside git |
| The index schema, the check context and the scope summary were undefined | The sections above |
| Unknown levels were not validated | STD-01 rejects a level other than core, company or project |
