<!--
  Review instructions for this repository, written by team-os "adopt in a repository".
  Claude Code's /code-review and its managed Code Review read this file from the default branch,
  never from the pull request being reviewed. Merge a change to this file before relying on it.
  On an unprotected default branch, the managed service ignores the instructions that lower a
  severity, exclude paths, or cap nits. The team-os conformance review applies them either way.
-->
# Review instructions

## What Important means here

Reserve Important for findings that would:
- break behavior;
- leak data;
- block a rollback;
- or violate a blocking rule of this repository's engineering standard.

Examples: incorrect logic, a missing acceptance criterion, personal data in logs or errors, a migration that is not backward compatible, a transaction held open across a network call.

Style, naming and refactoring suggestions are Nit at most.

## Cap the nits

Report at most five Nits per review.

## Do not report

- Anything CI already enforces: lint, formatting, type errors, the test suite.
- Generated files, lockfiles and vendored code: {{paths}}.
- Speculation without a concrete scenario that fails.
- Rewrites of code the change did not touch.

## Always check

- Behavior claims cite `file:line` in the source, not an inference from naming.
- Each acceptance criterion in the pull request record (`AE1`, `AE2`…) is met, and named by at least one test.
- No personal data or credentials appear in logs, errors, fixtures or evidence.
- {{company rules: cite the rule id, for example "NAM-1: new identifiers are in English"}}
- {{project rules}}

## The standard that applies

{{Paths to the engineering standard at each level: core (the team-os plugin), company, project.}}
