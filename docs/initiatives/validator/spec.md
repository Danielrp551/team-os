# Spec: the validator

Living document. It describes visible behavior only. When the implementation could change without anyone noticing, the detail belongs in `design.md`.

## Problem

Only three things are checked by a machine on this repository today: credentials, the two manifests, and Claude Code's plugin validation, which runs by hand. The checker of the standard's format lives outside the repository. Nothing checks a company instance or an adopted repository. Thirteen rules name the validator as their guard, and it does not exist ([STATUS §1](STATUS.md#1-measured-diagnosis-2026-12-21)).

## Who it is for

- **The maintainer of the core**, who changes the standard, the skills and the plugin.
- **The owner of a company instance**, who keeps the declarations, the runbook and the pinned core.
- **Every team that adopts team-os in a repository**, through pre-commit and CI.

## Success criterion

1. On this repository's current tree, the validator reports 0 problems.
2. On a set of seeded mistakes, one per check, it reports every one under that check's id, with its file and line.
3. It runs in CI and in pre-commit, in under 10 seconds on this repository.
4. Each rule whose guard is the validator changes its `Enforced by` from "to build" to the guard, through `amend-standard`.

Measured by the validator's own tests, which hold the seeded mistakes and run in CI.

## How it is invoked

```
node <plugin>/scripts/validate.mjs [<path>] [--base <git ref>] [--format text|json] [--write-index] [--today <YYYY-MM-DD>]
```

- **`<path>`** is the repository to check, the current folder by default.
- **The scopes are detected from what the repository holds:**

  | Scope | Detected by |
  |---|---|
  | standard | a folder of area files with rule blocks: `plugins/*/standard/` in the core, `plugin/standard/` in an instance, the path the team-os block declares in a project |
  | plugin | `.claude-plugin/marketplace.json` |
  | instance | `core.lock` at the root |
  | adopted repository | the team-os block in `AGENTS.md` |

  The first line of every run names the scopes it found.
- **`--base`** is the git ref that changes are compared with. Without it, in CI, the base comes from the event: the target branch of a pull request, or the commit before a push. In pre-commit, it is the last commit, against what is staged. When no base exists, the checks that need one say they were skipped.
- **`--format json`** prints the findings as JSON, for tools. Text is the default.
- **`--write-index`** writes `index.json`. It is the only option that writes anything.
- **`--today`** fixes the date for checks that expire, so tests are repeatable (TO-TST-7).

## Every check has an id

Each check has a stable id, such as `STD-03`, listed in `design.md` with the mistake that triggers it. The tests seed that mistake and assert that particular id, not just a failing run.

## Acceptance criteria

**Every run**

| ID | Given | When | Then | Covered by |
|---|---|---|---|---|
| AE1 | A tree with no problems | The validator runs | It exits 0. It prints the scopes found, and one summary line per scope with its count of problems and warnings | `run.test.mjs`: AE1, and the real repository |
| AE2 | A tree with a problem | The validator runs | It prints `file:line: error <check id> message` (`warning` for a warning), where the message names the rule block concerned, if there is one. It exits 1 | `run.test.mjs`: AE2; every case in `standard.test.mjs` |
| AE3 | The same run, inside GitHub Actions | The validator runs | The first 10 problems appear as error annotations and the first 10 warnings as warning annotations, on their file and line. The full list goes to the job summary | `run.test.mjs`: both AE3 tests |
| AE4 | A scope that is detected but holds nothing to check, such as a standard folder with no rule blocks, or a marketplace with no local plugin | The validator runs | It reports a problem, so an empty scan never passes (TO-TST-3) | `standard.test.mjs`: STD-00; `plugin.test.mjs`: PLG-00; `instance.test.mjs`: INS-00 |
| AE5 | An unknown option, an unreadable file, a base that git cannot resolve, or a crash | The validator runs | It exits 2 with the reason, so a broken run is never read as a clean one | `run.test.mjs`: AE5; `plugin.test.mjs`: an unresolvable `--base` and CI base |
| AE6 | A check that enforces a rule of the standard (for example the `deny` rules of TO-SEC-2) | The rule is in `warn` | Its violations are warnings and the run still passes. In `block`, they fail the run. Checks of team-os's own formats and records always fail the run | `standard.test.mjs`: the two STD-12 cases in warn and in block |

**F1. The standard, at any level**

| ID | Given | When | Then | Covered by |
|---|---|---|---|---|
| AE7 | An area file without the header sentence of `rule-format.md` | The validator runs | It reports it | `standard.test.mjs`: the three STD-01 cases |
| AE8 | A rule block that breaks the format: a missing field; a malformed or repeated id; a lowercase normative word outside bold, code and quotes; a SHOULD in `block`; a `block` state with no date; an `Enforced by` that is none of the four kinds; a `block` rule enforced by `to build` or `review`; a tombstone with no `Retired:` line and date | The validator runs | It reports each one under its own check id | `standard.test.mjs`: STD-02 to STD-10, and the passing tombstone and date |
| AE9 | A rule with **Varies** | It names no rule of a higher level, or a rule of the same level | It reports it | `standard.test.mjs`: the four STD-11 cases |
| AE10 | A project or company prefix | It equals the core's `TO`, or the prefix of the other level | It reports it | `standard.test.mjs`: the three STD-12 cases |
| AE11 | MUST rules enforced by `review` or `to build` | The validator runs | It lists them as the queue of guards to build, in two groups, without failing | `run.test.mjs`: AE11 |
| AE12 | A standard folder | The validator runs with `--write-index` | It writes `index.json` in that folder, sorted by id. Without the option, an `index.json` whose content differs from the rule blocks is a problem | `run.test.mjs`: AE12; `standard.test.mjs`: the two STD-13 cases |
| AE13 | A markdown link to a file, or to an anchor, that does not exist: relative, or absolute to this repository's own files on GitHub | The validator runs | It reports it. Other external links are not checked | `standard.test.mjs`: STD-14 and STD-15 cases |

**F2. The plugin**

| ID | Given | When | Then | Covered by |
|---|---|---|---|---|
| AE14 | A change to any file under the plugin folder that the marketplace points to, compared with the base | The plugin's version is not a higher semantic version than at the base | It reports it | `plugin.test.mjs`: the PLG-01, pre-commit and GitHub cases |
| AE15 | A skill whose `name` differs from its folder or breaks the open standard's name format; whose `description` passes 1,024 characters; that uses a frontmatter field outside the open standard and the fields an ADR allows (`when_to_use`, ADR 0009); whose `description` plus `when_to_use` pass 1,536 characters; or whose body, after the frontmatter, passes 500 lines | The validator runs | It reports each one | `plugin.test.mjs`: PLG-02 to PLG-08 with boundaries and overlaps; `frontmatter.test.mjs` |

**F3. Amendments**

| ID | Given | When | Then | Covered by |
|---|---|---|---|---|
| AE16 | A rule block whose text differs from the base, beyond whitespace at line ends | Its **History** has no new dated line | It reports it, and the run fails whatever the rule's state (ADR 0027) | `amendments.test.mjs`: the AMD-01 cases |
| AE17 | A rule block present at the base | It is gone, with no tombstone in its place | It reports it | `amendments.test.mjs`: the AMD-02 cases |
| AE18 | An id that is a tombstone at the base | It comes back as a rule | It reports it, because an id is never reused | `amendments.test.mjs`: AMD-03 |
| AE19 | A new History entry `Amended`, `Promoted`, `Re-frozen` or `Redacted`, or a new tombstone | It does not contain `approved by <who>` (for a tombstone, in its `Retired` line) | It reports it | `amendments.test.mjs`: the AMD-04 cases |
| AE33 | A rule that is new against the base | Its History has no `Added YYYY-MM-DD` entry | It reports it | `amendments.test.mjs`: AMD-05 |
| AE34 | A change a machine can classify: `warn` to `block`, `block` to `warn`, MUST to SHOULD, a higher debt count; or an old History entry removed or rewritten | The new entry its class needs is missing (`Promoted`, `Amended`, `Re-frozen`, or an approved `Redacted`) | It reports it | `amendments.test.mjs`: AMD-06 and AMD-07 |

**F4. A company instance**

| ID | Given | When | Then | Covered by |
|---|---|---|---|---|
| AE20 | `plugin/standard/declarations.md` with a `## TO-DCL-<n>` section missing, or still holding a `{{` placeholder | The validator runs | It reports each one | `instance.test.mjs`: the declarations, INS-01 and INS-02 cases |
| AE21 | `core.lock` | Its `sha` differs from the core's `sha` in the marketplace, or the instance plugin depends on the core with a version range | It reports each one | `instance.test.mjs`: the INS-03 and INS-04 cases |
| AE22 | Production systems declared in TO-DCL-6 | `plugin/runbook/incident-runbook.md` is missing or still holds a `{{` placeholder | It reports it | `instance.test.mjs`: the INS-05 cases |

**F5. An adopted repository**

| ID | Given | When | Then | Covered by |
|---|---|---|---|---|
| AE23 | The team-os block | It has no end marker, a second begin marker, sits only in a code fence, lacks a required line (Verification policy and Configuration module only where the repository has code), or holds a `{{` placeholder or an empty value | It reports each one, by the rule of the line | `repo.test.mjs`: the REP-01 and REP-02 cases |
| AE24 | `CLAUDE.md` | Its first line is not `@AGENTS.md` | It reports it. Lines below the import are the project's own and are not checked | `repo.test.mjs`: the REP-03 cases |
| AE25 | `.claude/settings.json` and `.team-os/adoption.json` | Settings are missing, unreadable or without `language`; a deny rule that `company.deny` lists is missing; or `adoption.json` is missing, unreadable, or its `company.deny` is not a non-empty list | It reports each one | `repo.test.mjs`: the REP-04, REP-05 and REP-09 cases |
| AE26 | The repository root | `REVIEW.md` is missing, or git, without a person's own excludes, would not ignore `CLAUDE.local.md` or `.claude/settings.local.json` | It reports each one | `repo.test.mjs`: the REP-06 and REP-07 cases |
| AE27 | A file that `.team-os/adoption.json` manages, other than `CLAUDE.md` | Its hash, taken with line endings normalized to LF, differs from the recorded one, or the file is gone | It reports it as a warning, because a project may have changed it on purpose | `repo.test.mjs`: the REP-08 cases |
| AE28 | A `team-os-exception:` marker in a file git tracks or would add, other than markdown | It lacks its reason, decision or date, names an id the repository does not know, is missing from its project rule's **Exceptions**, or its `until` date has passed. Or a project rule lists an exception with no marker. Markers of core and company rules are checked on their own (ADR 0029) | It reports each one | `repo.test.mjs`: the EXC cases |
| AE29 | A debt file `.team-os/debt/<ID>.txt` | It has more entries than at the base, an entry whose `until` date has passed or is malformed, a count that differs from its project rule's **Debt** field, or an id the repository does not know | It reports each one | `repo.test.mjs`: the DEBT cases |
| AE30 | A company repository | It adds the core's pre-commit hook, or calls the reusable workflow, pinned to a commit of the core | The validator runs there, on each commit or on each push | level 3: a throwaway repository through pre-commit, and this repository's CI through the workflow |

**F6. Work artifacts, if the appetite allows.** Not built: the appetite was spent on F1 to F5. Both criteria are a follow-up.

| ID | Given | When | Then | Covered by |
|---|---|---|---|---|
| AE31 | An acceptance criterion in a `spec.md` | It has neither a test that names its id nor evidence in **Covered by** | It reports it (TO-TST-6) | not built: F6 did not fit the appetite, a follow-up in the core's STATUS |
| AE32 | A fix pull request | It touches no test | It reports it (TO-TST-1) | not built: F6 did not fit the appetite, a follow-up in the core's STATUS |

## Non-functional requirements

| Requirement | Number | How it is measured |
|---|---|---|
| Speed | Under 10 seconds on this repository | The run's own elapsed time, which the validator prints last, on the CI runner |
| Node | Node 22 or later | The tests run on Node 22 and on the version the pre-commit hook pins |
| Dependencies | Zero npm packages | A test fails if `package.json` declares a dependency, or if the code imports anything other than `node:` modules and its own files |
| A pure reader | The reader imports nothing from `node:` | A test fails if a file of the reader imports a `node:` module (ADR 0028) |
| Portability | The same output on Linux and Windows | The tests run in CI on `ubuntu-latest` and `windows-latest` |
| Network | None | A test fails if the code imports `node:http`, `node:https`, `node:net` or `node:dns`, or calls `fetch` |
| Side effects | Nothing written, except `index.json` when asked | The tests check that `git status --porcelain` is empty after a run |
| Determinism | The same input gives the same output | Problems are sorted by file, line and check id. A test runs twice and compares |
| Exit codes | 0 clean, 1 problems, 2 a broken run | The tests assert each one |

## Out of scope

- The hooks, a separate initiative that reuses the reader.
- The skills export script for Codex and OpenCode.
- Running other guards such as Ruff or ESLint. The validator checks that they are declared, not their results.
- Fixing anything. The validator reports; people and agents fix.

## Open questions

- Whether the debt ratchet also takes the output of external guards, or only the validator's own checks: the maintainer, at design.
- How the validator recognizes a fix pull request, for AE32: the maintainer, when F6 is planned.

## Changes

| Date | What changed in behavior | Phase |
|---|---|---|
| 2026-12-21 | The validator checks the standard's format, builds `index.json`, and checks links and anchors | F1 |
| 2026-12-21 | It compares with a base, requires a higher version for a changed plugin, and checks skills' frontmatter. The empty plugin scan is a marketplace with no local plugin, not a plugin with no skills | F2 |
| 2026-12-21 | Against a base, every change to a rule carries its record: new entries, append-only History, approvers, no removed or revived ids, and the four class changes a machine can see | F3 |
| 2026-12-21 | A company instance: declarations, `core.lock`, dependencies on the core, and the runbook. A declarations file is not an area, and a finding can take the state of the rule it names | F4 |
| 2026-12-21 | An adopted repository: the block, settings, ignored files, managed files, exceptions and debt, and the project standard the block declares. Company repositories run it through pre-commit and a reusable workflow | F5 |
| 2026-12-21 | TO-DCL-1 to TO-DCL-10 and TO-SEC-2 name the validator as their guard, by editorial amendment. F6 is not built | close |
