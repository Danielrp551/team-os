# 0005. Make AGENTS.md the single instruction file for every agent

- **Status:** accepted
- **Date:** 2026-12-20
- **Decider:** Daniel Rivas Pareja

## Context

Most of the people who will use team-os work with Claude Code, and some use Codex, OpenCode or another coding CLI. Each agent reads its own instruction file:

- **Claude Code** reads `CLAUDE.md`. It reads `AGENTS.md` only when there is no `CLAUDE.md`, `.claude/CLAUDE.md` or `CLAUDE.local.md` in the working directory or above it. Sharing one file is documented as a `CLAUDE.md` that imports `@AGENTS.md` (`code.claude.com/docs/en/memory.md`, consulted 2026-12-20).
- **Codex** reads `AGENTS.md` (OpenAI documentation, through the research of 2026-12-20).
- **OpenCode** was not verified.

Hooks, subagents and the plugin format of Claude Code do not run in the other tools.

In the first adopting company, the two instruction files had diverged:
- in one repository, `AGENTS.md` was a stale copy of `CLAUDE.md`, with 597 lines against 266, and it lacked the hard rules;
- in others, the two files were text copies with "Claude" replaced by "Codex".

## Decision

- **`AGENTS.md` is the single source of instructions.** `CLAUDE.md` imports it with `@AGENTS.md` and adds only what is specific to Claude Code.
- **Skills use only the frontmatter fields of the open Agent Skills standard**, so other tools can read them. Exceptions are decided skill by skill.
- **Hooks and subagents are Claude Code only.** Whatever must hold for everyone is enforced in CI, which does not care which agent wrote the code.

## Alternatives considered

### Claude Code only
Why not: the people using other agents would keep getting stale or missing rules, which is exactly today's problem.

### Generate one file per tool from a single source
Tools such as rulesync and ruler do this. Why not: more machinery to maintain, while `AGENTS.md` plus an import already covers the tools in use.

## Consequences

- **Good:** every agent reads the same instructions, and CI holds the line for everyone.
- **Bad:**
  - Agents other than Claude Code get no hooks or subagents.
  - Two details are still open:
    - which folder each of those agents reads skills from;
    - how to handle Claude-only fields such as `disable-model-invocation` on skills that have side effects.
- **Ties us to:** the `AGENTS.md` convention, now stewarded by the Agentic AI Foundation.

## How we will know it was wrong

People using other agents report rules they never received, or the import breaks on some surface where Claude Code cannot read `AGENTS.md`.
