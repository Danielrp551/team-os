# F4 · instance · Plan

## Scope

- **In:** the checks INS-00 to INS-05 on a company instance. They cover AE20 to AE22, and AE4 for an instance with no declarations.
- **Out:**
  - whether a declared value is right, which stays with review;
  - the contents of the runbook beyond its placeholders;
  - the instance's CI and update pull request, which `create-instance` writes;
  - adopted repositories, in F5.
- **Also fixes:**
  - **The declarations file was read as an area file.** The instance template `templates/instance/declarations.md` has a `Level:` line, so F1 would demand the BCP 14 sentence and an `index.json` of it, and every new instance would fail STD-01 and STD-13. Now a file with no rule blocks and at least one `## TO-DCL-<n>` section is a declarations file, not an area.
  - **Findings of one check can take different rules' states.** INS-01 and INS-02 report per declaration, and each declaration is its own TO-DCL rule. The runner learns a third severity source: the rule named in the finding.
- **Visible result:** a clean invented instance, "Acme", passes, and each seeded mistake is reported under its id.
- **Method:** tests first. The fixture and the tests are written and seen to fail before the checks exist.

## Assumptions checked

| Assumption | How it was checked | Holds |
|---|---|---|
| An instance has `core.lock` at its root | `create-instance/references/instance-layout.md`, "`core.lock`" | yes |
| The declarations live in `plugin/standard/declarations.md`, with one `## TO-DCL-<n> · …` section each | The instance layout's path table, and `templates/instance/declarations.md` | yes |
| Which declarations an instance makes | The **Applies to** of each TO-DCL rule: all but TO-DCL-5 name "company instance". The template has no TO-DCL-5 section | yes. The required set is read from the core's rules, not hard-coded |
| The core is listed by a `git-subdir` source with a `sha`, under the name `team-os` | The instance layout's marketplace example | yes |
| `core.lock` holds one `key: value` per line | The instance layout | yes |
| Without a core standard in the repository, core rules come from the `index.json` shipped with the validator | F1's design | yes. Their **Applies to** is in the index |

## Design for this phase

### The instance scope

- **An instance is detected by `core.lock` at the root,** or by a marketplace that lists `team-os` from a remote source. In the second case, a missing `core.lock` is INS-03.
- **The first line** names `instance (.)`.
- **One summary line:** `instance: <present> of <required> declarations, <n> errors, <n> warnings`.
- **Which core rules are read.** The core rules come from the `index.json` shipped next to the validator. In an instance, the validator runs from the commit that `core.lock` pins, through pre-commit and the reusable workflow (D-5), so that index is the pinned core's.

### The declarations file

- **`plugin/standard/declarations.md`.**
- **In any standard folder, a file is a declarations file, not an area,** when it has no rule block (`### X · Y`) and at least one `## TO-DCL-<n> · …` heading outside fenced code.
- **A standard folder that holds a declarations file is not empty** for STD-00, so an instance may start with declarations and no rules of its own.
- **Sections** are its `## TO-DCL-<n>` headings. **Fields** are the `- **Name:** value` lines inside them; a value runs until the next field or heading, and a paragraph after the last field is not part of it.
- **A placeholder** is `{{…}}` outside inline code, fenced code and `<!-- -->` comments. So a command such as `` `${{ secrets.TOKEN }}` `` is not one.
- **The expected fields** of each section are those of the template shipped with the validator, `templates/instance/declarations.md`.
- **The required declarations** are the core's TO-DCL rules whose **Applies to** names "every company instance" without a condition after it.
  - Today that is every one but TO-DCL-5, which applies to repositories with code, and TO-DCL-9, which applies to instances "with LLM features".
  - A present optional section is still checked for placeholders.

### `core.lock`

- **One `key: value` per line,** split at the first `: `. Line endings are normalized, and `#` lines are comments.
- **Required keys:** `repository`, `path`, `sha` and `version`.
- **`sha` is 40 hexadecimal characters,** compared without regard to case.
- **`repository` is compared with the marketplace entry's `url`,** both reduced to `owner/name`: a `https://github.com/` prefix and a `.git` suffix are dropped, and case is ignored.

### The runbook path

- **The first line of the TO-DCL-6 "Incident runbook" field,** with backticks, a markdown link's target, a `#anchor` and a final period removed.
- **`none`, in any case, with or without backticks or a period,** means no runbook.
- **The path is relative to the instance root,** and the template's field now says so. A path that leaves the root, or names a folder, is reported.

### The checks

| Id | Fires when | Line | Severity |
|---|---|---|---|
| INS-00 | The instance has no `plugin/standard/declarations.md` | `core.lock`, or the marketplace, 1 | contract |
| INS-01 | A required declaration has no section | the declarations file, 1 | the TO-DCL rule missing |
| INS-02 | A placeholder anywhere in the file; a field of the template missing from its section; a field with an empty value; a repeated section; a section for a declaration the core does not have | that line, or the section's heading | the section's TO-DCL rule; TO-DCL-1 outside any section |
| INS-03 | No `core.lock` where the marketplace pins the core; a required key missing or repeated; a `sha` that is not 40 hex characters; `sha`, `repository` or `path` differing from the marketplace's `team-os` entry; no such entry, more than one, or one that is not `git-subdir` with a `sha` | the `core.lock` line, or 1 | contract (ADR 0024) |
| INS-04 | A local plugin, or a marketplace entry, depends on `team-os` with a version: an object with `version` | the line of `"team-os"` in that file | contract (ADR 0024) |
| INS-05 | The runbook TO-DCL-6 names does not exist, leaves the root, is a folder, or holds a placeholder | the runbook field, or the placeholder's line in the runbook | TO-DCL-6 |

When INS-00 fires, INS-01, INS-02 and INS-05 do not run.

**Left out:** dependency names that the marketplace does not list, and cross-marketplace dependencies. `claude plugin validate` and the install test of `create-instance` cover them.

## Changes by file

| File | Change |
|---|---|
| `plugins/team-os/lib/declarations.mjs` | New: the declarations file's sections and fields, and `core.lock` |
| `plugins/team-os/lib/rules.mjs` | `parseArea` marks a declarations file, so it is not an area |
| `plugins/team-os/scripts/checks/standard.mjs` | STD-00 counts a declarations file as content |
| `plugins/team-os/templates/instance/declarations.md` | The runbook field says its path is from the instance root |
| `plugins/team-os/scripts/checks/instance.mjs` | New: INS-00 to INS-05 |
| `plugins/team-os/scripts/validate.mjs` | The instance scope, its summary, and severity taken from the finding's rule |
| `tests/validator/fixtures/instance/` | New: a clean Acme instance, with its marketplace, `core.lock`, company plugin, a role bundle, a company area, declarations and runbook |
| `tests/validator/instance.test.mjs` | New: the tests below, written first |
| `docs/initiatives/validator/spec.md`, `design.md` | The coverage of AE20 to AE22, and the declarations-file rule |
| `plugins/team-os/.claude-plugin/plugin.json` | Version 0.0.25 |
| `CHANGELOG.md`, `STATUS.md`, the initiative's `STATUS.md` | The phase |

## Tests

Written before the checks, and seen to fail first. Seeded cases assert the exact set of findings with their severity, then disappear without their check.

| Test | Covers | Kind |
|---|---|---|
| The clean Acme instance passes, naming the instance scope and its summary | AE1 | new |
| A declarations file is not an area: no STD-01 and no STD-13 on it; a standard folder with only declarations is not empty | AE20, AE4 | new |
| The template copied as is: one INS-02 per placeholder, and nothing else | AE20 | new |
| INS-00: no declarations file; INS-01, INS-02 and INS-05 then stay silent | AE4 | new |
| INS-01: a missing required section, as a warning naming its rule; a missing TO-DCL-5 or TO-DCL-9 section is not reported | AE20 | new |
| INS-02: a placeholder in a field and in the header; an empty field; a deleted field; a repeated section; a section TO-DCL-99. Not a placeholder: `{{` in inline code, a fence or a comment | AE20 | new |
| Multi-line and nested field values, and the TO-DCL-6 paragraph after its field, pass | AE20 | new |
| INS-03: no `core.lock` while the marketplace pins the core; a missing `sha`; a short `sha`; a different `sha`; a different `repository`; no pinned `team-os` entry. Passing: an upper-case `sha`, a full `https://…git` URL, CRLF line endings, extra remote plugins | AE21 | new |
| INS-04: an object dependency with `version` in a bundle, and in a marketplace entry. Passing: `"team-os"`, `"team-os@acme-team-os"` and `{ "name": "team-os" }` | AE21 | new |
| INS-05: a missing runbook; one with a placeholder; a path that leaves the root; a folder. Passing: `none` in three spellings; a path in backticks; a path as a markdown link | AE22 | new |
| Severity per finding: with a core copy that puts TO-DCL-2 in `block`, a missing TO-DCL-2 section is an error and a missing TO-DCL-3 one stays a warning; the JSON finding carries its rule | AE6 | new |

## Risks

| Risk | Mitigation |
|---|---|
| A company writes its declarations in another file or another heading level | The path and the headings come from the template that `create-instance` copies. The validator reports the missing file (INS-00) rather than guessing |
| The required set changes when the core adds a declaration | It is read from the pinned core's index, so an instance meets the declarations of the core it pins |

## Independent review of this plan (2026-12-21, read-only)

| Finding | What changed |
|---|---|
| `{{` in real commands, TO-DCL-9's condition, and an instance with only declarations would have been flagged | Placeholders are `{{…}}` outside code and comments; required declarations exclude conditional ones; a declarations file is content for STD-00 |
| The runbook field carries a paragraph after it, and its path could be written many ways | The first line only, with backticks, links, anchors and a final period removed; `none` in any spelling; the path from the root, said in the template |
| `core.lock` and the marketplace could be compared loosely: short or placeholder `sha`, missing keys, URL forms, a missing `core.lock` | Required keys, 40-hex `sha`, `owner/name` normalization, and an instance detected by its pinned core too |
| Placeholders in the header and deleted fields would pass | INS-02 scans the whole file, and compares each section's fields with the shipped template |
| INS-04's dependency forms were undefined | Strings and objects without `version` pass; objects with it fail, in plugins and in marketplace entries |
| The core rules' source contradicted itself | It is the shipped index, which is the pinned core's when run through pre-commit or the workflow |
| The TO-DCL rules still say "to build" | They are amended through `amend-standard` once F5 builds the rest of their guards, so each rule changes once |
