# How the team-os skills reach Codex and OpenCode

**Date:** 2026-12-24.

**Method.**
- A research subagent read the documentation and the source of Codex, OpenCode, the open Agent Skills specification and three skill installers on 2026-12-24.
- The maintainer's session then ran each tool on a Windows laptop, each in a throwaway home folder, so no person's configuration was touched:
  - **Codex CLI 0.147.0**, installing team-os from GitHub, from a local folder, and through an invented company marketplace;
  - **OpenCode 1.19.6**, the `latest` tag on npm, reading the skills from a clone of the public core;
  - **thirteen OpenCode runs** with its free models, before and after the note on the plugin root, and without the permission line.
- Sources were read at these commits: Codex `e5704dc` (2026-12-24) and OpenCode `v1.19.6`.

**Legend:** [F] fact, from a run or a source · [I] interpretation.

## The question

ADR 0026 planned a script to export the skills for people who use Codex or OpenCode. Before building it: do these tools need it?

## Codex

- [F] **It installs a Claude Code marketplace as it is.** It reads `.claude-plugin/marketplace.json`. Run:

  ```
  codex plugin marketplace add Danielrp551/team-os
  codex plugin add team-os@team-os
  ```

  `codex plugin list` showed `team-os@team-os  installed, enabled  0.0.42`.
- [F] **The installed copy holds the whole plugin:** `skills`, `standard`, `templates`, `scripts`, `lib`, `hooks` and `agents`. Every path the skills name after `${CLAUDE_PLUGIN_ROOT}` exists in it, 20 of 20.
- [F] **Through a company marketplace that lists the core as `git-subdir`, pinned by `sha`,** it installed that exact commit. This was run with an invented instance, `acme-team-os`.
- [F] **It does not follow plugin dependencies.** In the invented instance, `codex plugin add acme-data@acme-team-os` installed the role bundle alone. `team-os` and `acme`, which the bundle lists in `dependencies`, stayed "not installed".
- [F] **A marketplace given as a local path is not refreshed by `codex plugin marketplace upgrade`.** A second `codex plugin add` installed the new version.
- [F] **When Codex loads plugins, it starts a background upgrade of its Git marketplaces,** and a refreshed marketplace reinstalls its plugins (`core-plugins/src/manager.rs`, `plugins-marketplace-auto-upgrade` and `ForceReinstall`). Read in the source, not run.
- [F] **`codex plugin marketplace upgrade` refreshes a Git marketplace.** On 2026-12-25, after 0.0.43 reached `main`, it took the copy installed from GitHub from 0.0.42 to 0.0.43, and the installed skills held the note on the plugin root.
- [F] **Codex does not fill in `${CLAUDE_PLUGIN_ROOT}`.** The model receives it as text.
- [F] **Its skill parser reads `name`, `description` and `metadata.short-description`,** so `when_to_use` is not read (consulted 2026-12-21, [`other-agents.md`](../../plugins/team-os/skills/adopt-repo/references/other-agents.md)).
- [F] **It also reads skills from `~/.agents/skills`, `$CODEX_HOME/skills`, `.agents/skills` and `.codex/skills`** (its source, read by the research subagent).

## OpenCode

- [F] **`skills.paths` in `opencode.json` adds skill folders,** and a leading `~/` is the home folder (`packages/core/src/v1/config/skills.ts` and `packages/opencode/src/skill/index.ts`). It also reads `.claude/skills` and `.agents/skills`, in the project and in the home folder (opencode.ai/docs/skills, consulted 2026-12-24).
- [F] **`opencode debug skill` listed the eight team-os skills** from a clone of the core at `~/team-os`, with this configuration:

  ```json
  {
    "skills": { "paths": ["~/team-os/plugins/team-os/skills"] },
    "permission": { "external_directory": { "~/team-os/**": "allow" } }
  }
  ```

- [F] **By default, a read outside the project asks for permission,** except inside each skill's own folder (`packages/opencode/src/agent/agent.ts`). The standard is outside every skill's folder.
  - Without the `permission` line, 1 of 2 runs asked before reading the standard. A third ended with no output after four minutes and is not counted.
  - With it, 0 of 5 asked.
  - The pattern expands `~/` and compares with forward slashes, without case on Windows (`permission/index.ts`, `core/src/util/wildcard.ts`).
- [F] **Its skill tool tells the model "Base directory for this skill: <folder>"**, and says that relative paths start there (`packages/opencode/src/tool/skill.ts`).
- [F] **OpenCode does not fill in `${CLAUDE_PLUGIN_ROOT}`.**
- [F] **Its loader keeps only `name` and `description` from the frontmatter,** so `when_to_use` is not read (`isSkillFrontmatter` and `Info` in `packages/opencode/src/skill/index.ts`). Read in the source, not run.
- [F] **On Windows PowerShell, `git clone <url> ~/team-os` creates a folder named `~` inside the current folder.** PowerShell passes `~` to git as it is. `"$HOME/team-os"` works in both shells (found by the reviewer, 2026-12-24).

## The note on the plugin root

Each run asked a free model to "use the build-system skill, open the shared working method file it names", and to reply with the path and the file's first line.

| | Runs | Went straight to the file | Searched | Permission prompts |
|---|---|---|---|---|
| Without the note | 4, with 3 models | 3 | 1, through the person's home folder | 1 |
| With the note | 5, with 3 models | 5 | 0 | 0 |

- [F] One more run without the note failed before doing anything, with no output, and is not counted.
- [I] Most models infer the plugin root from the skill's folder. The note covers the run that does not. That run is the one that costs the person a dialog.
- [I] Five runs are a small sample. They show that the note does not confuse a model, not how often it helps.

## Installers

- [F] **`npx skills` (vercel-labs/skills) installs one skill folder at a time into `.agents/skills/<name>`,** for OpenCode, Claude Code, Codex and others (its README, consulted 2026-12-24). The README says nothing about Claude Code variables.
- [F] `gh skill` and `openskills` also install by skill folder (read by the research subagent, 2026-12-24).
- [I] None of them brings the standard or the templates, which live outside the skill folders. An installer would need the same rewrite the export script was for.

## What could not be verified

- Whether Codex's own model follows the note. There was no logged-in Codex account.
- Whether Codex reports anything about the team-os mod's `hooks/hooks.json`, which is in Claude Code's format.
- OpenCode's next line, built from its `main` branch, which is not on npm's `latest` tag.
