# Research: the validator

**Date:** 2026-12-21. **Level:** 2.

**Method.**
- A research subagent read the primary sources raw: pre-commit's documentation and source, GitHub's documentation, the documentation of four linters, changesets, Anthropic's official plugin repository, Claude Code's documentation, the Agent Skills specification, and Node's documentation and release schedule.
- It ran one experiment on Windows: a hook repository with a dependency-free `package.json`, used by another repository through pre-commit.
- It sampled 82 `SKILL.md` files from Anthropic's two public skill repositories.
- The maintainer's session re-checked two facts in the downloaded files:
  - pre-commit's `node.py` requires `package.json`;
  - GitHub's contexts page documents `github.action_path` and `job.workflow_sha`.

**Legend:** [F] fact from the source · [E] the subagent's experiment · [I] interpretation.

## 1. pre-commit with `language: node`

- [F] A hook repository must have a `package.json` at its root, or `additional_dependencies`. Otherwise pre-commit fails with "`language: node` must have package.json or additional_dependencies" (`pre_commit/languages/node.py`).
- [F] `.pre-commit-hooks.yaml` lives at the root of the hook repository. With `language: node`, `entry` is the name of an executable that the package provides, usually through `bin` in `package.json` (pre-commit.com, "node").
- [F] A hook with no matching files is skipped, unless `always_run: true`. `pass_filenames: false` stops pre-commit from passing file names (`commands/run.py`).
- [F] pre-commit 4.x needs Python 3.11 or later (`setup.cfg`). On Windows it always downloads Node through `nodeenv`.
- [E] A root `package.json` with no dependencies and a `bin` pointing to `plugins/x/scripts/validate.mjs` worked on Windows, with `language_version: 22.12.0`. The script ran in the consuming repository's root and received no arguments. The first run took 1 minute 18 seconds, to download Node.
- [E] With the default `language_version`, it failed on Windows. `nodeenv` 1.10.0 picked an alpha build of Node 27 and crashed parsing its version. That is a known, closed bug (nodeenv #453 and #471), and pre-commit #3794 asks to require nodeenv 1.11.1 or later.

**Decision: adopt.**
- A root `package.json` with no dependencies and a `bin` to the validator.
- A root `.pre-commit-hooks.yaml` with `language: node`, an exact `language_version`, `pass_filenames: false` and `always_run: true`.

The root files serve pre-commit only, so they stay outside the plugin.

## 2. GitHub Actions in an adopting repository

- [F] A private repository may call a reusable workflow or use an action from any public repository, also from another account. The caller's Actions permissions policy still applies (`reusing-workflow-configurations`, `find-and-customize-actions`).
- [F] The ref may be a full commit SHA, "the safest" option.
- [F] A called workflow gets the caller's `GITHUB_TOKEN`, and permissions can only go down.
- [F] A composite action reads files of its own repository through `github.action_path`. A reusable workflow checks out its own source with `job.workflow_repository` and `job.workflow_sha` (`contexts`, verified in the downloaded page).
- [F] The annotation syntax is `::error file=…,line=…,title=…::message`. Messages escape `%`, `\r` and `\n`, and properties also escape `:` and `,` (`workflow-commands`; the escaping is in `@actions/core`'s `command.ts`).
- [F] At most 10 error, 10 warning and 10 notice annotations per step, and 50 per job. This figure is in `actions/toolkit`'s `problem-matchers.md`, not in GitHub's own documentation.

[I] A reusable workflow keeps the whole job in team-os's hands: the checkout depth, the Node version and the permissions. The adopting repository writes four lines.

**Decision: adapt.**
- A reusable workflow in the core, which adopting repositories call pinned to the same commit as their instance's `core.lock`.
- The validator writes the first 10 errors and the first 10 warnings as annotations, and the full list to the job summary (`$GITHUB_STEP_SUMMARY`).

## 3. How linters report

- [F] ESLint, markdownlint-cli2 and Vale all exit 0 when clean, 1 with problems, and 2 when the tool itself fails. Warnings alone exit 0 (each project's CLI documentation).
- [F] JSON output is common. SARIF ships only with markdownlint-cli2.

**Decision: adopt** exit codes 0, 1 and 2, text output by default, and `--format json`. **Discard** SARIF for now.

## 4. "Changed without a version bump"

- [F] changesets requires a changeset file per change. It does not compare version numbers (`changeset status`).
- [F] Anthropic's official plugin repository runs `claude plugin validate` per folder and has no version bump check. To find what changed, it checks out with `fetch-depth: 0` and uses `pull_request.base.sha`, then `event.before`, then `origin/main` as the base (`validate-plugins.yml`).
- [F] `actions/checkout` fetches one commit by default. `github.base_ref` exists only on pull request events.
- [F] In pre-commit, a commit hook works on what is staged.
- [I] No standard check exists, so it is written: read `version` from `plugin.json` at the base and now, and require a higher one when anything under the plugin changed.

**Decision: adapt** the base resolution of Anthropic's repository:
- the pull request's base;
- then the commit before a push. A new branch gets zeros there, so it falls back to `origin/main`;
- in pre-commit, what is staged against `HEAD`.

## 5. What `claude plugin validate` already checks

- [F] It checks the manifests, the component paths, the frontmatter of every skill, agent and command (that it exists and parses), reserved names, and that `version` is present. It does not check `version` against semver, nor a bump (`plugins/cli-reference`, `manifest-reference`).
- [F] The Agent Skills specification allows six frontmatter fields: `name`, `description`, `license`, `compatibility`, `metadata` and `allowed-tools`.
  - `name` is at most 64 characters of `a-z`, `0-9` and `-`. It does not start or end with a hyphen, has no `--`, and equals its folder.
  - `description` is at most 1,024 characters.
- [F] Claude Code accepts 20 fields, among them `when_to_use`. Claude Code's documentation warns that uploading a skill to claude.ai or the API with a field outside the six fails with "Unexpected key(s)".

[I] `when_to_use`, allowed by [ADR 0009](../../decisions/0009-write-agent-facing-content-in-english.md), would make an upload of these skills to claude.ai fail. That is a known cost of the trigger phrases, not a new one.

**Decision: discard** repeating what `claude plugin validate` does. **Adopt** the specification's limits on `name` and `description`: a check is added for each (PLG-06 and PLG-07).

## 6. Node with no dependencies

- [F] `node:test` is stable since Node 20.0.0 (`doc/api/test.md`).
- [F] Node 20 reached its end of life on 2026-04-30. Node 22 ends on 2027-04-30, and Node 24 on 2028-04-30 (`nodejs/Release/schedule.json`).
- [F] In the 82 sampled skill files, frontmatter uses:
  - plain and quoted scalars;
  - three block scalars (`|`, `|-`);
  - one inline sequence;
  - dash lists in two fields;
  - one nested map four levels deep, under `hooks`.
- [I] A YAML subset parser is enough: plain and quoted scalars, block scalars, dash lists, inline sequences and a one-level map for `metadata`. Anything else is rejected with a clear message. Line endings are normalized first, because git on Windows converts them (seen in the experiment).

**Decision: adopt** `node:test`. Node 22 is the minimum, and the pre-commit hook pins a Node 24 version, the latest long-term release. **Adopt** the subset parser.

## What could not be verified

- The annotation limit is not in GitHub's own documentation.
- Whether a pinned `language_version` works on macOS and Linux with no Node installed: tested on Windows only.
- Whether a `.mjs` `bin` works in a checkout forced to CRLF.
- How many Actions minutes a GitHub Free organization includes for private repositories, and whether an organization policy blocks third-party workflows by default.
