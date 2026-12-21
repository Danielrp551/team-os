# How agents read a repository's instructions and skills, and how to adopt a standard in an existing repository

**Date:** 2026-12-21.

**Method.** A research subagent read every source raw on 2026-12-21: documentation pages as markdown or converted HTML, and source files on GitHub. The browser rung was not needed. The maintainer's session re-checked three facts in the downloaded pages:
- Codex's skill locations;
- OpenCode's skill locations;
- the Claude Code settings keys that wait for workspace trust.

**Legend:** [F] fact from the source · [I] interpretation.

## Claude Code

All from `code.claude.com/docs/en/`.

- **`memory`**
  - [F] `AGENTS.md` is read only when no `CLAUDE.md`, `.claude/CLAUDE.md` or `CLAUDE.local.md` exists in the working folder or above it.
  - [F] The documented pattern is a `CLAUDE.md` whose first line is `@AGENTS.md`, followed by Claude-only lines. The imported file is not read twice.
  - [F] A `CLAUDE.md` symlink fails on Windows without Developer Mode, or arrives as plain text.
  - [F] Parent folders' `CLAUDE.md` files load at start and concatenate. Subfolders' files load when a file there is read.
  - [F] The aim is under 200 lines per file.
  - [F] `CLAUDE.local.md` must be added to `.gitignore` by hand.
- **`settings` and `settings-reference`**
  - [F] `language`, `permissions.deny`, `hooks`, `enabledPlugins` and `extraKnownMarketplaces` may be set in a project file.
  - [F] `permissions.allow`, `additionalDirectories`, `extraKnownMarketplaces` and most `env` values wait for the folder to be trusted. Deny rules do not wait.
  - [F] Some keys never apply from a repository, such as `pluginConfigs` and `strictKnownMarketplaces`.
  - [F] `extraKnownMarketplaces` maps a name to a `source` (`github` with `repo`, or `git` with `url`) and an optional `autoUpdate`.
- **`hooks`.** [F] A plugin's hooks run where the plugin is enabled. The hook input carries `cwd`, and `CLAUDE_PROJECT_DIR` is available.
- **`plugins/install` and `plugins/org`.** [F] `enabledPlugins` in a repository installs nothing. User scope enables a plugin in every project.
- **`code-review-customize`**
  - [F] `REVIEW.md` lives at the repository root and is read from the base or default branch, never from the pull request's own changes.
  - [F] Local `/code-review` follows it from version 2.1.333.
- **`commands`.** [F] `/init` suggests improvements to an existing `CLAUDE.md` instead of overwriting it.

## OpenAI Codex CLI

- **`AGENTS.md`** (developers.openai.com/codex, and `codex-rs` source)
  - [F] Codex reads `AGENTS.override.md` or `AGENTS.md` from the project root down to the current folder.
  - [F] It caps the combined size at 32 KiB by default (`project_doc_max_bytes`).
  - [F] It loads no project instructions in a project that is not trusted.
  - [F] It reads `CLAUDE.md` only if added to `project_doc_fallback_filenames`.
- **Skills.** [F] Codex reads `.agents/skills` in the current folder, its parents and the repository root, plus `$HOME/.agents/skills`, admin and system locations.
- **Skill parser.**
  - [F] The parser reads `name`, `description` and `metadata.short-description`, and does not reject unknown fields.
  - [I] So `when_to_use` is ignored. This is deduced from the source, not run.
- **Hooks.** [F] Codex has its own hooks, which must be reviewed and trusted, by hash, before they run.

## OpenCode

From opencode.ai/docs, and the documentation source on GitHub.

- **Instructions**
  - [F] OpenCode loads `AGENTS.md` files up to the project root.
  - [F] It reads `CLAUDE.md` only in a folder without `AGENTS.md`, and does not expand `@` imports.
- **Skills.** [F] OpenCode reads `.opencode/skills`, `.claude/skills` and `.agents/skills`, in the project and at user level.
- **Plugins.**
  - [F] Its plugins are JavaScript or TypeScript packages.
  - [F] The documentation does not mention reading Claude Code plugins.

## The AGENTS.md convention (agents.md)

- [F] Plain markdown, with no required fields.
- [F] In a monorepo the nearest `AGENTS.md` to the edited file wins.
- [F] No size limit is documented.

## Adopting into an existing repository

- **GitHub Spec Kit**
  - [F] It manages a block between start and end markers in an agent's context file.
  - [F] It asks for a clean working tree before adding to an existing project, and warns against inventing standards to fill a template.
  - [F] Its upgrade stops when a managed file was edited by hand.
- **Agent OS.** [F] It asks for confirmation before overwriting a project's standards.
- **pre-commit.** [F] Run `pre-commit run --all-files` when adding new hooks. In CI, `--from-ref` and `--to-ref` limit the run to changed files.
- **gitleaks.**
  - [F] The pre-commit hook scans only what is staged.
  - [F] A history scan writes a report, which can serve as a baseline (`--baseline-path`).
  - [I] A baseline only hides a finding, so a credential is rotated before it enters one.

## Not verified

- Codex ignoring `when_to_use` at run time: read in the parser, not run.
- How OpenCode treats unknown frontmatter fields, and whether it reads Claude Code plugins in any form.
- Whether deny rules apply before trust in every Claude Code surface, beyond the CLI pages read.
- How a gitleaks baseline behaves after a history rewrite.
