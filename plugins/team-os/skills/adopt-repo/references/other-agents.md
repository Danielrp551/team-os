# Other agents: Codex and OpenCode

All facts were consulted on 2026-12-21.

| | Instructions | Skills | Hooks | Claude-only frontmatter |
|---|---|---|---|---|
| **Claude Code** | `CLAUDE.md` files, so `@AGENTS.md` in `CLAUDE.md` (`memory`) | The team-os plugin | The plugin's, in adopted repositories | Read |
| **Codex CLI** | `AGENTS.md` from the project root down to the current folder, up to 32 KiB combined. Nothing from a project that is not trusted (developers.openai.com/codex, and its source) | `.agents/skills` in the current folder, its parents and the repository root, plus `~/.agents/skills` | Its own format (`hooks.json`), reviewed and trusted by hash | Its parser reads `name`, `description` and `metadata.short-description`, so `when_to_use` is ignored (deduced from the source, not run) |
| **OpenCode** | `AGENTS.md`, and `CLAUDE.md` only in a folder without `AGENTS.md`. It does not expand `@` imports (opencode.ai/docs/rules) | `.opencode/skills`, `.claude/skills` and `.agents/skills`, in the project and at user level (opencode.ai/docs/skills) | Plugins written in JavaScript or TypeScript | Reads a few fields. The rest is not documented |

## What reaches them

- **The team-os block** reaches both, because it lives in `AGENTS.md`.
- **Claude-only lines** below the import in `CLAUDE.md` do not reach them, which is intended.
- **Skills:** the team-os skills ship inside the Claude Code plugin, which neither tool reads.

## How skills reach them

A core script, still to build, which each person who uses Codex or OpenCode runs once on their machine. It:
1. copies the team-os skills into `~/.agents/skills/team-os-<name>/`, a folder both tools read;
2. replaces `${CLAUDE_PLUGIN_ROOT}`, which only Claude Code expands, with the real path of the exported copy;
3. copies the standard and the templates next to them, so the skills' references resolve;
4. runs again after each core update.

The core's skills are never copied into each repository's `.agents/skills`. Each copy would drift with every core release.

## What this asks of every skill

Its `description` must say both what it does and when to use it, because Codex ignores `when_to_use`. The team-os skills already do.
