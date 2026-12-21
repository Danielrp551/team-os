# 0003. Combine spec-driven and test-driven development

- **Status:** accepted
- **Date:** 2026-12-20
- **Decider:** Daniel Rivas Pareja

## Context

Two approaches recur in how teams build with coding agents:
- **Spec-driven development (SDD).** A written specification comes before code, as in GitHub's Spec Kit, AWS Kiro specs and the `SPEC.md` interview in the Claude Code best practices.
- **Test-driven development (TDD).** A failing test comes before the fix or the feature.

Anthropic's security team describes writing pseudocode first and guiding Claude with TDD, and its guide to scaling agentic coding recommends TDD against "do everything" requests. Thoughtworks places spec-driven development in *Assess*: promising, but elaborate, and its specs are hard to review ([research](../research/2026-12-20-how-teams-standardize-agent-work.md)).

The maintainer's teams already use a combination of both, because they complement each other: the specification says *what* and *why*, and the tests prove *that it works*.

## Decision

The methodology for building a system uses both:
- a written specification, reviewed before any code;
- then test-first steps, where each behavior enters with a test that fails without it.

The specification stays small enough to be reviewed in one sitting. The exact steps are defined when that methodology is reviewed ([ADR 0002](0002-build-each-methodology-from-practice-and-approve-it-one-by-one.md)).

## Alternatives considered

### Spec-driven only
Why not: a specification does not prove behavior, and a reviewed spec can still ship code that does not meet it.

### Test-driven only
Why not: tests prove the pieces but not that the right thing is being built. On large changes the agent drifts without a written intent to check against.

## Consequences

- **Good:** every change has an intent that a person can review, and an automatic proof that it works.
- **Bad:** more upfront work on small changes. The methodologies have to scale the specification down for those, which is why resolving an issue gets its own methodology.
- **Ties us to:** a testable codebase. Projects without a test harness will need one before they can follow this.

## How we will know it was wrong

Specifications are written after the code to satisfy the process, or the test-first steps get skipped while the work is still accepted.
