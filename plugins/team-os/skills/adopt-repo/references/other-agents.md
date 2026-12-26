# Other agents: Codex and OpenCode

Facts on instructions were consulted on 2026-12-21. The installs and skill listings below were run on 2026-12-24, with Codex CLI 0.147.0 and OpenCode 1.19.6; what comes from a tool's source says so ([ADR 0034](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0034-reach-codex-and-opencode-through-their-own-loaders-with-a-note-on-the-plugin-root.md)).

| | Instructions | Skills | Hooks | Claude-only frontmatter |
|---|---|---|---|---|
| **Claude Code** | `CLAUDE.md` files, so `@AGENTS.md` in `CLAUDE.md` (`memory`) | The team-os plugin | The plugin's guards | Read |
| **Codex CLI** | `AGENTS.md` from the project root down to the current folder, up to 32 KiB combined. Nothing from a project that is not trusted (developers.openai.com/codex, and its source) | The team-os plugin, installed from the company marketplace with `codex plugin`. Also `.agents/skills` and `~/.agents/skills` | Its own format. The team-os guards are a Claude Code mod and do not run | Its parser reads `name`, `description` and `metadata.short-description`, so `when_to_use` is ignored (deduced from the source, not run) |
| **OpenCode** | `AGENTS.md`, and `CLAUDE.md` only in a folder without `AGENTS.md`. It does not expand `@` imports (opencode.ai/docs/rules) | A clone of the core, named in `skills.paths`. Also `.opencode/skills`, `.claude/skills` and `.agents/skills` (opencode.ai/docs/skills) | Plugins written in JavaScript or TypeScript. The team-os guards do not run | Its loader keeps `name` and `description`, so `when_to_use` is ignored (deduced from the source of 1.19.6, not run) |

## What reaches them

- **The team-os block** reaches both, because it lives in `AGENTS.md`.
- **Claude-only lines** below the import in `CLAUDE.md` do not reach them, which is intended.
- **The skills** reach both, together with the standard and the templates they name:
  - Codex installs the plugin itself;
  - OpenCode reads them from a clone of the core.
- **The guards** do not reach either. Pre-commit and CI still check what they can.

## Codex

Codex reads a Claude Code marketplace as it is. The person uses the company's marketplace, with the same Git access as for Claude Code (step 2 of the [onboarding](../../create-instance/references/onboarding.md)):

```
codex plugin marketplace add <org>/<company>-team-os
codex plugin add team-os@<company>-team-os
codex plugin add <company>@<company>-team-os
```

- **Install the two plugins by name, not a role bundle.** Codex does not follow `dependencies`: a bundle installs alone, without the core or the company plugin.
- **The core comes at the commit the instance pins,** because Codex honors `git-subdir` with `sha`.
- **Updates come by themselves:** when Codex loads plugins, it refreshes its Git marketplaces in the background and reinstalls what changed (its source, read 2026-12-24). To update now, run `codex plugin marketplace upgrade`: on 2026-12-25 it took an install from GitHub to the new version.
- **Check:** `codex plugin list` shows both plugins as `installed, enabled`.

Without a company instance, for example to work on the core itself:

```
codex plugin marketplace add Danielrp551/team-os
codex plugin add team-os@team-os
```

## OpenCode

OpenCode has no marketplace. It reads skill folders named in its configuration.

1. Clone the core:

   ```
   git clone https://github.com/Danielrp551/team-os "$HOME/team-os"
   ```

   `"$HOME/team-os"` works in PowerShell and in bash. PowerShell passes a bare `~` to git as it is, which clones into a folder named `~` inside the current one.
2. In `~/.config/opencode/opencode.json`, add:

   ```json
   {
     "skills": { "paths": ["~/team-os/plugins/team-os/skills"] },
     "permission": { "external_directory": { "~/team-os/**": "allow" } }
   }
   ```

   - The `permission` line matters. Without it, each read of the standard or the templates outside a skill's own folder asks for permission.
   - For the company's own skills, clone the instance too, and add its `plugin/skills` folder to `paths` and its folder to `external_directory`.
3. **Check:** `opencode debug skill` lists the team-os skills.
4. **Update:**
   - to follow the core's `main`: `git -C "$HOME/team-os" pull`;
   - to follow the instance's pin instead: `git -C "$HOME/team-os" fetch`, then `git -C "$HOME/team-os" checkout <the sha in the instance's core.lock>`. Run both again each time the pin moves. `pull` does not work on a pinned clone.

## What this asks of every skill

- **Its `description` says both what it does and when to use it,** because neither tool reads `when_to_use`. The team-os skills already do.
- **If any file of the skill names `${CLAUDE_PLUGIN_ROOT}`, its `SKILL.md` carries this line under its title:**

  ```
  > Paths that start with `${CLAUDE_PLUGIN_ROOT}` are in this skill's plugin. If that name reached you as it is, it means the folder two levels above the one that holds this file.
  ```

  Only Claude Code fills in the variable. The validator checks that the line is in the `SKILL.md` (PLG-09).

Never copy the core's skills into each repository's `.agents/skills`. Each copy would drift with every core release.
