# 0001. Use the empresa-os working method in this repository

- **Status:** accepted
- **Date:** 2026-12-20
- **Decider:** Daniel Rivas Pareja

## Context

team-os is built over many sessions with coding agents, and every session starts with no memory of the previous one. Without a fixed place for the purpose, the current state and the reasons behind each choice, a new session re-discusses what was already settled.

The author already runs [empresa-os](https://github.com/Danielrp551/empresa-os), a standard for operating a company as code. Its working method rests on four pieces:
- a short context file read in every session;
- a status board;
- one decision record per decision, with the alternatives that were discarded;
- a validator.

empresa-os applies this to company folders but not to its own repository, which has no status board and no decision records.

## Decision

This repository follows that method from its first commit:
- `AGENTS.md` and `CLAUDE.md` hold the permanent context;
- `STATUS.md` is the board;
- every decision gets a record in `docs/decisions/` that follows the empresa-os template, translated to English.

The file names are in English, as [ADR 0009](0009-write-agent-facing-content-in-english.md) requires: `STATUS.md` instead of `ESTADO.md`, and `docs/decisions/` instead of `90-decisiones/`.

## Alternatives considered

### Keep the decisions in one table
This is what the company brain does, with a single `decisions.md`. Why not: a table row has no room for the discarded alternatives, and the alternatives are the part that saves the next discussion.

### No formal method until there is code
Why not: the most expensive decisions in a project come before the first line of code: scope, boundaries, structure and distribution. Those are the ones that most need their reasons kept.

## Consequences

- **Good:**
  - A new session can learn what the project is, where it stands and why it is shaped this way, in minutes.
  - The method is the same one the author already uses elsewhere.
- **Bad:**
  - Every decision costs a written record.
  - `STATUS.md` has to be kept current, or it misleads.
- **Ties us to:** nothing hard to leave. The records are plain markdown files.

## How we will know it was wrong

Sessions keep re-opening settled questions even though their records exist, or `STATUS.md` goes weeks without an update while the work keeps moving.
