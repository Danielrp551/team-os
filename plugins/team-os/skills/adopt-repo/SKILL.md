---
name: adopt-repo
description: Bring an existing repository under team-os and its company's standard, at a basic level or a full one, one repository or many at once. Everything the repository and its workspace already say is rescued into the right level, the team-os block, CLAUDE.md and agent settings are written, credentials in the history are checked, and the result is delivered as a reviewed pull request per repository. Use when a repository starts following team-os, when its agent instructions are outdated or diverging, or when a whole set of repositories should be brought to the company's basics.
when_to_use: >-
  Trigger phrases: "adopta team-os en este repo", "pon este repo en el estándar", "actualiza el AGENTS.md y el CLAUDE.md",
  "pasa todos los repos al estándar", "estandariza los repos", "adopt team-os in this repo",
  "bring this repo to the standard", "standardize all our repositories".
license: MIT
---

# Adopt team-os in a repository

> Paths that start with `${CLAUDE_PLUGIN_ROOT}` are in this skill's plugin. If that name reached you as it is, it means the folder two levels above the one that holds this file.

Adopting a repository makes it follow the core and its company's standard. It is done boldly: a whole set of repositories can be brought to the company's basics in one pass, one branch and one pull request each. It is done safely: nothing that exists is lost or overwritten without approval.

Five rules hold throughout:

1. **Rescue before you write.** What the repository, and the workspace folder above it, already say is mapped to the level where it belongs. Nothing is dropped silently.
2. **Never overwrite a diverging file.** When `AGENTS.md` or `CLAUDE.md` already exist and differ, propose the merge, and wait for approval.
3. **An old credential is rotated before anything else.** A credential found in the history goes to the owner at once, and is never put in a baseline while it still works (TO-SEC-3).
4. **Work on a branch, deliver a pull request.** Ask before every push and before opening a pull request. The lead merges it, never the agent.
5. **Adoption is repeatable.** Running it again rewrites only what it manages: the team-os block between its markers, and the files listed in `.team-os/adoption.json`. It stops if a managed file was edited by hand.

Talk to the person in their language. Files follow the language the company declares. The company's declarations (`standard/declarations.md` in the instance) are the defaults. The team-os block holds only what the project changes.

## Two levels

| Level | What it does | When |
|---|---|---|
| **Basic** | `AGENTS.md` with the team-os block, `CLAUDE.md` importing it, `.claude/settings.json` (language, credential deny rules, the company marketplace), `.gitignore` entries, `REVIEW.md`, and pre-commit with gitleaks. Rescues what the repository's own files say | Every repository, including the ones nobody works on daily. It can run on many repositories at once |
| **Full** | Basic, plus the CI workflow, lint and type checks with their measured debt, the project standard, and the rescue of the workspace's instruction files outside git | A repository with active work |

The files and their content are in [`references/repo-files.md`](references/repo-files.md).

## Steps for one repository

**1. Branch.** Fetch, and branch `team-os/adopt` from the default branch with a clean tree (TO-GIT-3).

**2. Inventory, read-only.**
- The repository's instruction files: `AGENTS.md`, `CLAUDE.md`, `CLAUDE.local.md`, `.claude/`, and the folders of other agents (`.codex/`, `.opencode/`, `.agents/`).
- **At full level,** the instruction files of the workspace folders above the repository, which live outside git.
- Its settings, CI, pre-commit, existing standards, and how it tests.
- **A credential scan of the whole history,** with `gitleaks git`. Findings go only to the owner. See [`references/repo-files.md`](references/repo-files.md), "Credentials at adoption".

**3. The rescue map.** Map every existing instruction to its destination, following [`references/rescue-map.md`](references/rescue-map.md).

**⏸ Checkpoint 1.** The project lead approves the inventory and the rescue map. In fleet mode, one approval covers the plan for the whole set ([`references/fleet.md`](references/fleet.md)).

**4. Write the files** of the chosen level, from [`references/repo-files.md`](references/repo-files.md) and the templates in `${CLAUDE_PLUGIN_ROOT}/templates/repo/`. Merge into existing files as the map says. Record what you manage in `.team-os/adoption.json`, with the company facts the guards and the validator read: the prefix, the deny rules, the shared branches the instance declares, and the production patterns of its runbook.

**5. Measure the debt, at full level.** Run the guards that already exist, such as the lint rules of TO-COD-5, TO-COD-7 and TO-SEC-7, and record how many violations there are today. Do not freeze them: the freeze happens when a rule is promoted to `block` (`${CLAUDE_PLUGIN_ROOT}/standard/rule-format.md`, section "Debt").

**6. Verify.**
- A new session in the repository loads `AGENTS.md` through `CLAUDE.md`, and lists the team-os skills.
- `pre-commit` passes on the changed files.
- CI is green.
- At full level, the team-os validator accepts the block, once the validator exists.

**⏸ Checkpoint 2.** The lead reviews the whole diff **before the push**.

**7. Pull request.** Ask, then push and open it. The description lists:
- what was rescued, and where it went;
- what was removed, with the approval;
- the measured debt;
- the credential scan result, as "clean" or "reported to the owner", never the finding itself.

If running pre-commit on all files would reformat much of the code, that goes in a separate pull request.

**⏸ Checkpoint 3.** The lead merges.

## Fleet mode: many repositories at once

Use it to bring a set of repositories to the basic level in one pass. One branch and one pull request per repository, one summary table for the whole set, and one plan approval. Follow [`references/fleet.md`](references/fleet.md).

## Other agents

People who use Codex or OpenCode read `AGENTS.md`, so the team-os block reaches them. Codex installs the team-os plugin from the company marketplace, and OpenCode reads the skills from a clone of the core. See [`references/other-agents.md`](references/other-agents.md). Never copy the core's skills into each repository: they would drift with every core release.

## The guards

The plugin is installed at user scope, so its guards run in every project. Each one works out which repository a command acts on, and acts only where that repository's `AGENTS.md` holds the team-os block. The credential guard and the standard guard act in every folder. Once a repository is adopted, the status line reads `team-os: guards on`.

What each guard does, what the person sees, and what to do when one is wrong: [`references/guards.md`](references/guards.md). Put its short note for the team in the adoption's pull request.

## Known traps

| Trap | What to do |
|---|---|
| A `CLAUDE.md`, or even a `CLAUDE.local.md`, makes Claude Code stop reading `AGENTS.md` | `CLAUDE.md` starts with `@AGENTS.md`. A sentence such as "read AGENTS.md" is not an import |
| A `CLAUDE.md` symlink to `AGENTS.md` fails on Windows, or arrives as plain text | Import, never link |
| An old credential in the history | Rotate it first. A baseline only hides the finding |
| `REVIEW.md` does not apply to the adoption's own pull request, because it is read from the default branch | Say so in the pull request. It applies from the next one |
| `enabledPlugins` in the repository installs nothing | Each person installs their bundle once (`${CLAUDE_PLUGIN_ROOT}/skills/create-instance/references/onboarding.md`) |
| The marketplace in `.claude/settings.json` waits for the folder to be trusted, and is ignored silently until then | Expected. The person's own install does not depend on it |
| A long `AGENTS.md` eats Codex's 32 KiB budget for instruction files | Keep the team-os block short. Move detail to the project standard |
| Instructions that live outside git are lost, or contradict each other | The rescue map, at full level |
| Pre-commit on all files reformats the whole repository | A separate pull request |

## What this produces

- One pull request per repository, with its rescue map, its measured debt at full level, its credential scan result, and the note for the team about the guards.
- `.team-os/adoption.json` in each adopted repository.
- In fleet mode, the summary table for the whole set.

## Completion criteria

- The repository's `CLAUDE.md` imports `AGENTS.md`, and the team-os block is present.
- Every existing instruction has a destination, approved.
- The history was scanned for credentials, and any finding was reported and rotated.
- The pull request was reviewed and merged by the lead.

## Sources

The ideas come from these sources. No text was copied from any of them:
- Claude Code documentation (consulted 2026-12-21):
  - `memory`: `AGENTS.md` is read only when no `CLAUDE.md` exists, and the `@AGENTS.md` import;
  - `settings` and `settings-reference`: which keys wait for trust, and which never apply from a repository;
  - `hooks`: plugin hooks run where the plugin is enabled;
  - `code-review-customize`: `REVIEW.md` is read from the default branch;
  - `commands`: `/init` suggests instead of overwriting.
- OpenAI Codex documentation and source: `AGENTS.md` discovery and its byte budget, `.agents/skills`, and the skill frontmatter it parses.
- OpenCode documentation: `AGENTS.md` over `CLAUDE.md`, and skills from `.claude/skills` and `.agents/skills`.
- The AGENTS.md convention (agents.md): nested files, the nearest wins.
- GitHub Spec Kit: markers around a managed block, a clean tree before adopting, and a manifest that stops an update over hand-edited files.
- Agent OS: confirmation before overwriting a project's standards.
- pre-commit and gitleaks: `--all-files` when adding hooks, and a history scan with a baseline report.
