# F2 · plugin · Plan

## Scope

- **In:**
  - the base of comparison: `--base`, and the base taken from pre-commit and from GitHub Actions;
  - the frontmatter reader;
  - the checks PLG-00 to PLG-08.

  It covers AE14 and AE15, and the part of AE5 about a base git cannot resolve.
- **Out:**
  - amendments, which F3 builds on the same base;
  - the adopters' pre-commit hook and CI template, in F5;
  - `metadata.pluginRoot` in a marketplace: not read in this phase;
  - limits on `compatibility` and `metadata`.
- **Also fixes:**
  - **AE4's example, "a plugin with no skills".** The role bundles of an instance hold only dependencies, so a plugin with no skills is legitimate. The empty scan of the plugin scope is a marketplace with no local plugin. The spec and the design are corrected in this change.
  - **One check is added: PLG-08,** a frontmatter that is missing, unreadable, or without `name` or `description`.
- **Visible result:** a change to a skill without a version bump fails pre-commit and CI under PLG-01.

## Assumptions checked

| Assumption | How it was checked | Holds |
|---|---|---|
| pre-commit tells a hook it is running | pre-commit's documentation ("new in 2.5.0"), and `run.py` line 417 sets `PRE_COMMIT=1` | yes |
| In a commit hook, the working tree holds what is staged | pre-commit stashes unstaged changes on a commit ([research §1](../../research.md#1-pre-commit-with-language-node)) | yes. Untracked files stay, so pre-commit compares the index, not the working tree |
| The CI event carries the base | `pull_request.base.sha`, the push's `before`, `merge_group.base_sha`, and `repository.default_branch` ([research §4](../../research.md#4-changed-without-a-version-bump)) | yes |
| The validator job fetches the whole history | `.github/workflows/validate.yml`: `fetch-depth: 0` in the `validator` job | yes |
| The skills' frontmatter uses a small YAML subset | The 8 skills: plain one-line scalars, `>-` blocks, no nesting, no plain value with `: ` or ` #`. Descriptions are 382 to 577 characters, combined with `when_to_use` at most 869, and bodies at most 199 lines | yes |

## Design for this phase

### The base

The base is the commit that the current state is compared with. It is always a **merge base**, so commits that arrived on the other side are never counted as changes here.

| Situation, in this order | Base | Changed paths | If the base cannot be resolved |
|---|---|---|---|
| `--base <ref>` | `git merge-base <ref> HEAD` | the working tree and untracked files that are not ignored, against the base | exit 2 with git's message |
| `PRE_COMMIT=1` | `git merge-base HEAD @{upstream}` when the branch has an upstream; otherwise `HEAD` | the index against the base: `git diff --cached` | no `HEAD` (the first commit): skipped, and said so |
| `GITHUB_ACTIONS=true` with `GITHUB_EVENT_PATH` | see the event table below | the working tree against the base | exit 2, saying the workflow needs `fetch-depth: 0` |
| anything else | none | none | skipped, and said so |

**pre-commit compares against what was already pushed,** when the branch has an upstream, because that is what a marketplace serves.
- A `git commit --amend` after a bump is not flagged again.
- Several local commits need one bump between them.
- `pre-commit run --all-files` checks the unpushed changes too.

**Events:**

| `GITHUB_EVENT_NAME` | Base |
|---|---|
| `pull_request`, `pull_request_target` | `pull_request.base.sha` |
| `merge_group` | `merge_group.base_sha` |
| `push` to a branch | `before`. When it is all zeros, or git cannot find it (a new branch, a force push), `origin/<repository.default_branch>` |
| `push` of a tag, a deleted ref, `workflow_dispatch`, `schedule`, any other | none: skipped, naming the event |

- An event file that is missing or cannot be parsed exits 2.
- git is called with `-z` for paths, and with stderr kept so the reason is printed.
- Files read at the base pass through `normalize`.

The context gains:
- `base`: `{ ref, sha, how, changed, show(path) }`;
- `baseNote`: why there is no base.

`show(path)` returns a file's text at the base, or `null` when the file does not exist there.

The text output gains a second line:
- `base: <ref> (<short sha>, <how>)`;
- or `base: none (<why>); PLG-01 skipped`.

The JSON report gains `base: { ref, sha, how }` or `base: { skipped: "<why>" }`.

### The plugin scope

- **The plugins** are the marketplace entries whose `source` is a string starting with `./`, that resolves inside the repository.
  - An object source is remote and is skipped.
  - A local source that does not exist is reported under PLG-00.
- **Their skills** are the files `<plugin>/skills/<name>/SKILL.md`. A plugin with no `skills/` folder is legitimate.
- **The first line** names `plugin (<dir>)` for each plugin.
- **One summary line per plugin:** `plugin plugins/team-os: version 0.0.23, 8 skills, 0 errors, 0 warnings`.
  - JSON carries the same in `summary.scopes`, as `{ scope: "plugin", path, version, skills, errors, warnings }`.
  - PLG findings carry the scope `plugin`.

### Frontmatter

`lib/frontmatter.mjs` reads:
- the block between a first line `---` and the next `---`;
- top-level `key: value` lines, keys case-sensitive;
- plain and quoted scalars;
- block scalars `|`, `|-`, `>`, `>-`, with YAML's folding and chomping;
- dash lists, inline sequences of scalars, and one-level maps.

It rejects, with the line and the reason:
- tabs in indentation;
- anchors (`&`), aliases (`*`) and tags (`!`);
- nesting deeper than one level, such as a `hooks:` map;
- a repeated key;
- a plain value holding `: ` or ` #`;
- a frontmatter that never closes.

It returns each field with its value and its key's line, and the line where the body starts.

### The checks

Lengths count Unicode code points of the parsed value. A threshold is exceeded only when passed: 1,024 is allowed, 1,025 is not.

| Id | Fires when | Line |
|---|---|---|
| PLG-00 | The marketplace lists no local plugin; or a local `source` points to a folder that does not exist | `marketplace.json`, the line of that `source`, or 1 |
| PLG-01 | A path under the plugin's folder changed against the base (`plugin.json` itself included); `<plugin>/.claude-plugin/plugin.json` existed at the base with a semantic version; and the current version is not higher. Also fires when the current version is missing or is not a semantic version | the `"version"` line of `plugin.json`, or 1 |
| PLG-02 | A skill's `name` differs from its folder | the `name` line |
| PLG-03 | A key outside `name`, `description`, `license`, `compatibility`, `metadata`, `allowed-tools` and `when_to_use` | that key's line |
| PLG-04 | `description` plus `when_to_use`, counted together with nothing between them, pass 1,536 | the `description` line |
| PLG-05 | The body, every line after the closing `---`, passes 500 lines. A final newline does not make a line | the first body line |
| PLG-06 | `name` is not 1 to 64 characters of `a-z`, `0-9` and single hyphens, neither starting nor ending with one | the `name` line |
| PLG-07 | `description` passes 1,024 | the `description` line |
| PLG-08 | No frontmatter, a construct the reader rejects, or no `name` or no `description` | the line concerned, or 1 |

**Which checks run together:**
- When the reader rejects a frontmatter (PLG-08), no other PLG check runs on that skill.
- A missing `name` gives PLG-08 alone, and a missing `description` the same.
- PLG-02 and PLG-06 are independent, and so are PLG-04 and PLG-07.

**Semantic versions:**
- `MAJOR.MINOR.PATCH`, numbers without leading zeros, with an optional pre-release and build.
- Comparison follows semver 2.0.0: build metadata is ignored, and a pre-release is lower than its release.
- Equal versions fail.
- A base version that is missing or not semantic skips the comparison, and only the current version is checked.

**Severity.** Every PLG check protects a contract and is an error.

## Changes by file

| File | Change |
|---|---|
| `plugins/team-os/lib/frontmatter.mjs` | New: the YAML subset reader |
| `plugins/team-os/scripts/checks/plugin.mjs` | New: PLG-00 to PLG-08, and semantic version comparison |
| `plugins/team-os/scripts/validate.mjs` | `--base`; base resolution; a `git` call that keeps stderr; the plugin scope; the `base:` line; the JSON fields |
| `plugins/team-os/scripts/README.md`, `standard/rule-format.md` | `--base`, and what is checked |
| `tests/validator/fixtures/core/plugins/acme-core/skills/` | Two clean skills, one with `when_to_use` and `metadata` |
| `tests/validator/helpers.mjs` | Helpers to commit a tree, and to give it an upstream through a local bare remote |
| `tests/validator/plugin.test.mjs`, `frontmatter.test.mjs` | New: the tests below |
| `tests/validator/run.test.mjs` | The JSON fields and the determinism with a base |
| `docs/initiatives/validator/spec.md`, `design.md` | AE4's example, PLG-08, the coverage of AE14 and AE15 |
| `plugins/team-os/.claude-plugin/plugin.json` | Version 0.0.23 |
| `CHANGELOG.md`, `STATUS.md`, the initiative's `STATUS.md` | The phase |

## Tests

The seeded tests work as in F1: an exact set of findings, then the same case in process without its check.

| Test | Covers | Kind |
|---|---|---|
| PLG-00: a marketplace with only a remote source; a local source that does not exist, next to a good one | AE4 | new |
| PLG-02 to PLG-08: one seeded case per way each table row names | AE15 | new |
| Boundaries: description at 1,024 and 1,025; combined at 1,536 and 1,537; body at 500 and 501 lines; name at 64 and 65 characters; a character outside the BMP counted once | AE15 | new |
| Overlaps: a 1,600-character description gives PLG-04 and PLG-07; a missing `name` gives PLG-08 alone; a nested `hooks:` gives PLG-08 alone | AE15 | new |
| PLG-01 with `--base`: no bump, an equal version, a lower one, and a malformed one fail; a bump passes; a change outside the plugin passes; a deleted file and an untracked file under the plugin count; a `plugin.json` edit without a bump fails; a new plugin is not checked; in a marketplace of two plugins only the changed one fires | AE14 | new |
| `--base main` from a branch behind `main`: `main`'s newer plugin commits do not count | AE14 | new |
| `--base` that git cannot resolve exits 2 | AE5 | new |
| `PRE_COMMIT=1`: a staged change fires and an unstaged one does not; with an upstream, an amend after a pushed bump does not fire; with no `HEAD`, the run skips and says so; `PRE_COMMIT=1` wins over `GITHUB_ACTIONS=true` | AE14 | new |
| GitHub events: a pull request base; a push `before`; a push with zeros falls back to the default branch; an unknown `before` falls back too; a tag push and `workflow_dispatch` skip naming the event; a base sha that is not in the clone exits 2; a malformed event file exits 2 | AE14, AE5 | new |
| With no base, the run passes and its second line says PLG-01 was skipped | AE14 | new |
| The frontmatter reader: every supported form, and each rejection with its line | AE15 | new, in process |
| Semantic versions: ordering, pre-releases, build metadata, leading zeros rejected | AE14 | new, in process |
| JSON carries the base and the plugin summary; two runs with a base give the same output | AE1, determinism | extended |
| The real repository passes, with its 8 skills | AE1 | extended |

## Risks

| Risk | Mitigation |
|---|---|
| pre-commit runs on a commit that touches only files outside the plugin, and PLG-01 fires | Only paths under the plugin's folder count; tested |
| A CI configured with a shallow checkout silently skips PLG-01 | In CI, an event base that cannot be resolved exits 2 and names the fix |
| A force push hides the previous commit | The push falls back to the default branch, and says so |
| The YAML subset rejects a valid skill written by someone else | The rejection names the construct and the line. The subset covers every construct in 82 sampled skills except nested maps, whose key would also fail PLG-03 |

## Independent review of this plan (2026-12-21, read-only)

| Finding | What changed |
|---|---|
| In CI, a base that could not be resolved (shallow clone, force push, other events) was a silent skip, so PLG-01 would never run and CI would stay green | In CI an event base that cannot be resolved exits 2. A push falls back to the default branch. Events with no base skip naming the event |
| pre-commit against `HEAD` gave false positives on `--amend` and checked nothing with `--all-files` | pre-commit compares the index with the merge base of `HEAD` and its upstream |
| `git diff <base>` counted `main`'s newer commits as changes | Every base is a merge base |
| The default branch name had no source; tag pushes, deletions, `merge_group` and `pull_request_target` were undefined | The event table |
| `git` swallowed stderr; paths could be quoted; files at the base were not normalized | A `git` call that keeps stderr, `-z`, and `normalize` |
| PLG-01 edges (missing or malformed versions, equal versions, the `plugin.json` edit) and PLG-00 edges (remote-only, a dangling source) were undefined | Defined above, each with a test |
| Overlaps between checks made exact-set tests ambiguous, and a nested `hooks:` was said to fail PLG-03 though the reader rejects it | "Which checks run together" |
| Boundaries and measurement of lengths and lines were undefined | Code points, strict "passes", parsed values, body lines defined |
| JSON had no place for the base or the plugin summary | Added |
| AE4's wording had to change in the same change, and AE14 and AE15 needed their coverage | Both done in this change |
