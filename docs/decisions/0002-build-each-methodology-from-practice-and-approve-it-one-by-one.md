# 0002. Build each methodology from practice and approve it one by one

- **Status:** accepted
- **Date:** 2026-12-20
- **Decider:** Daniel Rivas Pareja

## Context

Several open-source projects already package engineering methodologies as skills for coding agents. Among them are obra/superpowers (341,313 GitHub stars on 2026-12-20), Every's compound-engineering plugin, the official Anthropic plugins `feature-dev` and `code-review`, and HumanLayer's research-plan-implement flow ([research](../research/2026-12-20-how-teams-standardize-agent-work.md)).

The teams that will use team-os also have practices of their own that already work. For example:
- each session works on its own git worktree;
- a fix enters with a test that fails without it;
- production changes need explicit authorization.

Generic methodologies do not know those practices, and the teams' own documents do not know what the open-source projects learned.

## Decision

Each methodology is built by blending what the existing projects teach with what real teams already do. The maintainer reviews each one on its own, with a detailed explanation, before it is accepted. The initial list is open: a new methodology is proposed when the work shows the need for it, after analysis, review and research.

v1 does not bind the methodologies to any one company's standard. That company's standard gets updated after the first complete version of team-os exists.

## Alternatives considered

### Adopt an existing library as is
Why not: none of them knows the practices the teams already rely on, and none ships an engineering standard to work against.

### Write every methodology from scratch
Why not: it would discard what large, active projects have already learned the hard way.

### Bind every methodology to a company standard from v1
Why not: it couples the core to one company before the core exists. Updating that company's standard afterwards is cheap.

## Consequences

- **Good:** each methodology is both informed by the field and recognizable to the people who will use it. Nothing is accepted without the maintainer understanding it.
- **Bad:** reviewing one methodology at a time is slower than writing them all at once.
- **Ties us to:** a review step for every new methodology.

## How we will know it was wrong

Teams keep working around a methodology because it does not match how they actually work, or reviews pile up until they block the project.
