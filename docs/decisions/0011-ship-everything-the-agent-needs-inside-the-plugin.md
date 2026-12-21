# 0011. Ship everything the agent needs inside plugins/team-os/

- **Status:** accepted
- **Date:** 2026-12-20
- **Decider:** Daniel Rivas Pareja

## Context

Three facts from the Claude Code documentation, consulted 2026-12-20, shape the layout:
- Claude Code copies a marketplace plugin into its own cache, and "files outside the plugin directory aren't copied" (`plugins/loading.md`).
- A `git-subdir` source fetches only one subdirectory of a repository, with a sparse checkout (`plugins/marketplace-reference.md`). That is how a company instance will reference the public core.
- Inside a plugin skill, `${CLAUDE_PLUGIN_ROOT}` points to the installed plugin, so a skill can read files anywhere in the plugin (`skills.md`).

empresa-os keeps its standard at the repository root, in `estandar/`. Laid out that way here, the standard would never reach a user's machine.

## Decision

The repository separates two things:

- **The root holds what is used to build team-os:**
  - `README.md`, `AGENTS.md`, `CLAUDE.md` (which imports `@AGENTS.md`), `STATUS.md`, `CHANGELOG.md` and `LICENSE`;
  - `docs/decisions/`, with one file per decision, and `docs/research/`;
  - `.claude-plugin/marketplace.json`, CI, and pre-commit with gitleaks.
- **`plugins/team-os/` holds everything that reaches a user's machine:**
  - `standard/` and `skills/`. A skill *is* its methodology; there is no separate methodology document;
  - `agents/`, `hooks/`, and `scripts/` (the validator and the hook scripts);
  - `templates/`, with what a repository, an instance and the documents start from.

A company instance mirrors this:
- a private repository with a marketplace that lists the core, pinned to a commit with `git-subdir` and `sha`;
- the company's own plugin, which depends on team-os.

The project level lives in each project's repository.

## Alternatives considered

### The standard at the root, as in empresa-os
Why not: it would not reach users' machines.

### The whole repository as the plugin
Why not: it would ship research, decision records and the changelog to every machine, none of which the agent needs to work.

### Methodology documents separate from their skills
Why not: two copies of the same content drift. This is rule 4 of the empresa-os constitution: one source of truth.

### A company instance as a fork of the core
Why not: a fork means merging the core's changes by hand. A pinned reference updates with one line.

## Consequences

- **Good:**
  - What the agent needs is always on the machine.
  - The download stays lean.
  - Each methodology has a single source.
- **Bad:**
  - Everything in `plugins/team-os/` is downloaded to every machine, so it must stay lean.
  - `language: "spanish"` cannot go in this public repository's shared settings; it would force Spanish on any contributor.
- **Ties us to:** the plugin directory as the boundary of what ships.

## How we will know it was wrong

A skill needs a file that did not ship, or the plugin grows heavy with content agents never read.
