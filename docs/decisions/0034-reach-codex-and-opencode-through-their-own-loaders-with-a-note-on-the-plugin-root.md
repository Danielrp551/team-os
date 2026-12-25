# 0034. Reach Codex and OpenCode through their own loaders, with a note on the plugin root

- **Status:** accepted («apruebo,procede», 2026-12-24)
- **Date:** 2026-12-24
- **Decider:** the maintainer
- **Supersedes:** in part, [0026](0026-adopt-repositories-by-rescuing-first-at-two-levels-and-in-fleets.md): point 8, the script that exports the skills, and the export location it ties us to. The rest of that record stands.

## Context

- ADR 0026 planned a core script, still to build, for each person on Codex or OpenCode. It would:
  - copy the skills into `~/.agents/skills/team-os-<name>`;
  - replace `${CLAUDE_PLUGIN_ROOT}`, which only Claude Code fills in, with the real path;
  - copy the standard and the templates next to them;
  - and run again after each core update.
- **Known on 2026-12-24**, from the [research note](../research/2026-12-24-skills-in-codex-and-opencode.md):
  - **Codex 0.147.0 installs a Claude Code marketplace as it is,** with `codex plugin marketplace add` and `codex plugin add`. This was run, from GitHub and from a marketplace that lists the core as `git-subdir` pinned by `sha`. The installed copy holds the whole plugin, and every path the skills name exists in it.
  - **Codex does not follow plugin dependencies.** A role bundle installed alone, without the core or the company plugin it depends on. This was run.
  - **Codex refreshes its Git marketplaces when it loads plugins, and reinstalls what changed.** This comes from its source; it was not run.
  - **OpenCode 1.19.6 reads skill folders listed in `skills.paths`.** It listed the eight team-os skills from a clone of the core. A read outside a skill's own folder, such as the standard, asks for permission unless the configuration allows that folder.
  - **Neither tool fills in `${CLAUDE_PLUGIN_ROOT}`.** Both tell the model which folder holds the skill.
  - **Free models in OpenCode, asked to open a file a skill names:**
    - without a note, 3 of 4 runs found it, and 1 searched the person's home folder, which raised a permission prompt;
    - with the note, 5 of 5 went straight to the file.
  - **The skill installers** (`npx skills`, `gh skill`, `openskills`) copy one skill folder each and leave the variable as it is. The standard and the templates stay behind.
- **Not known:**
  - whether Codex's own model follows the note, because there was no logged-in Codex account to try it;
  - whether Codex reports anything about the team-os mod's `hooks/hooks.json`, which is a Claude Code format.

## Decision

1. **Codex installs the team-os plugin and the company plugin from the same marketplace** the company uses for Claude Code, with Codex's own plugin commands. It installs those two plugins by name, not a role bundle.
2. **OpenCode reads the skills from a clone of the core,** named in `skills.paths`, with the clone's folder allowed in `permission.external_directory`.
3. **Every `SKILL.md` whose skill names `${CLAUDE_PLUGIN_ROOT}` carries one line under its title** that says where the variable points, for any agent that receives it as it is. The validator checks that the line is there (PLG-09).
4. **There is no export script.**

## Alternatives considered

### The export script of ADR 0026
Why not:
- Each exported copy drifts until the person runs the script again.
- The script must work on Windows, macOS and Linux, and someone has to maintain it.
- Both tools already read the plugin, or a folder.

### Relative links instead of the variable
`../../standard/working-method.md` resolves in every tool.

Why not now:
- With the variable, Claude Code hands the model the exact path, and the 31 references would change in eight skills.
- The note keeps both.

It is the way out if a tool ever stops telling the model where the skill is.

### An installer such as `npx skills`
Why not: it installs one skill folder at a time, leaves the standard and the templates behind, and does not rewrite the variable.

### No note
Most runs found the file without it.

Why not: the run that did not went searching through the person's home folder and raised a permission prompt, which is friction the person pays for. One line per skill costs nothing.

## Consequences

- **Good:**
  - There is no script to build or maintain.
  - Codex receives updates the way Claude Code does, and keeps the instance's pin of the core.
  - OpenCode updates with `git pull`.
- **Bad:**
  - OpenCode follows the clone's branch, not the instance's pin, unless the person checks out the pinned commit.
  - A person on Codex gets the core and the company plugin, not the third-party tools a role bundle adds.
  - The guards do not run in either tool. Pre-commit and CI still check what they can.
  - Neither tool reads `when_to_use`, so they see only the `description`.
- **Ties us to:**
  - the exact text of the note, which PLG-09 matches;
  - skills at `<plugin>/skills/<name>/SKILL.md`, because "two levels above" holds only there;
  - the marketplace format, which Codex reads today.

## How we will know it was wrong

- A person on Codex or OpenCode reports that a skill could not find a file it names, or that reading the standard asked for permission.
- Codex stops reading Claude Code marketplaces, or OpenCode drops `skills.paths`.
