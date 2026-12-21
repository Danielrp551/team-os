# 0015. Research with judgment, as a shared step of every methodology

- **Status:** accepted
- **Date:** 2026-12-21
- **Decider:** Daniel Rivas Pareja

## Context

The first proposal for resolving an issue had no research step. Its steps looked inward only: the code, the data, the ticket. The open methodologies reviewed have the same gap ([research](../research/2026-12-21-issue-resolution-prior-art.md)):
- superpowers compares with similar working code in the same repository;
- Compound Engineering searches past tickets and pull requests;
- none of them looks at how others outside solved the same kind of problem.

The maintainer's teams work with a general method: **analyze, review, then research, then propose**. They research how others solved a problem, what experts, similar systems and open-source projects do, and the state of the art when it applies. Then they decide whether to adopt it as is, adapt it to their case, or discard it.

They also apply judgment:
- a bug caused by two calls in the wrong order needs no research;
- neither does a color change on a screen;
- a heavier or more complex issue does.

The method is the same for building a system, not only for issues.

## Decision

Research is a step of its own, placed **after review** (in an issue, after the root cause) and **before the proposal**. It is applied with an explicit criterion:

1. **When.** At least one signal holds:
   - the cause lives outside our code;
   - the fix has several reasonable forms and a costly wrong choice;
   - it is a problem others have solved well before;
   - it touches outside domain rules;
   - it touches a risk surface;
   - or a fix has already failed.

   Otherwise, no research, and that choice is written down in one line.
2. **How deep.** Level 0 (none), 1 (quick), 2 (comparative, delegated to a subagent) or 3 (state of the art).
3. **Where.** Sources in this order: what we already have, then the dependency, then outside sources. Each company instance declares the domain sources that apply to it.
4. **What it produces.** A Research section with each finding, its source and date, and a decision (adopt, adapt or discard), with facts and opinions kept apart.

One exception belongs to review: when the cause leads into code that is not ours, checking whether it is a known bug of that dependency is part of the diagnosis.

The method and the criterion are written **once**, in `plugins/team-os/standard/working-method.md`. Each methodology says which of its steps carries each move, and the level it usually needs.

## Alternatives considered

### Always research
Why not: it wastes time on cases like a color change, and teaches people to skip the step.

### Leave research implicit, as the open methodologies do
Why not: it is the gap that let the first proposal miss it entirely.

### Research before the diagnosis
Why not: without the cause, you research the symptom and find answers to a different problem.

### Repeat the criterion inside each methodology
Why not: five copies of the same rule drift apart. One source of truth.

## Consequences

- **Good:**
  - Complex cases benefit from what others already learned.
  - Simple cases cost one line.
  - A reviewer can see whether research was skipped on purpose.
- **Bad:** the judgment can be wrong. The one-line decision makes that visible after the fact, but it does not prevent it.
- **Ties us to:**
  - a shared standard file that every methodology depends on;
  - domain sources that each instance must declare for level 2 to work well.

## How we will know it was wrong

Issues that skipped research repeatedly turn out to have known solutions, or research is run on trivial cases often enough to slow the team down.
