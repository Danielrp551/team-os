# 0022. Keep each company's toolbox and code patterns in its instance

- **Status:** accepted
- **Date:** 2026-12-21
- **Decider:** Daniel Rivas Pareja

## Context

Teams rely on things that no core rule covers:
- skills and plugins they always use, such as a web-platform guidance plugin before writing client code;
- the company's knowledge base;
- their own code patterns, such as how a module is laid out or how a provider is called.

The maintainer asked where these go.

**Facts** (Claude Code documentation, consulted 2026-12-21):
- A plugin whose manifest has a `dependencies` array installs a curated set of plugins with one command. Adding a plugin to the set is a new version of that plugin. The documentation's example is role-specific bundles for a team (`plugins/dependencies`).
- A dependency from another marketplace installs only if the root marketplace allows it in `allowCrossMarketplaceDependenciesOn` (same page).
- Every installed skill adds its description to every session, and descriptions are dropped when the listing budget overflows (`skills`).

## Decision

1. **The toolbox and the patterns belong to each company's instance, not to the core.** Which tools and patterns fit depends on the company's stack.
2. **They reach people through three channels:**
   - **The toolbox.** The instance plugin declares, as dependencies, the plugins its people need, possibly as bundles by role. A short document says which tool to use for which kind of work.
   - **Company rules.** When using a tool is mandatory, it becomes a company rule in the standard's format.
   - **Patterns.** Company patterns are company rules with a reference example. A project's own patterns sit at the project level.
3. **The core's DCL area requires each company to declare:**
   - its toolbox by kind of work;
   - where its patterns live.
4. **The "create a company instance" methodology builds that content,** with the working method: inventory what people already use, research, propose, and have the owner approve one piece at a time.

## Alternatives considered

### Put the common tools and patterns in the core
Why not: they depend on each company's stack. Every company would load tools it does not use, which spends the skill listing budget in every session.

### Leave them to each person
Why not: that is how the first adopting company works today, and each repository's instructions already diverge.

### One bundle with every tool for everyone
Why not: the listing budget. Bundles by role keep each session's list short.

## Consequences

- **Good:**
  - The core stays generic.
  - Each company installs its own curated set with one command, and extends it with a new version.
- **Bad:**
  - The toolbox has to be curated and kept current by each company.
  - Cross-marketplace dependencies need an explicit allowlist.
- **Ties us to:** DCL listing the toolbox and the patterns, and the instance methodology building them.

## How we will know it was wrong

People keep installing the same tools by hand, or sessions miss descriptions because the bundles grew too large.
