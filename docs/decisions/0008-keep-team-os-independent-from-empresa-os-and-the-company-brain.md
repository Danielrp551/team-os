# 0008. Keep team-os independent from empresa-os and from a company brain

- **Status:** accepted
- **Date:** 2026-12-20
- **Decider:** Daniel Rivas Pareja

## Context

Two neighboring tools already exist:

- **empresa-os** says how a company operates: a constitution, ten areas, four document types, and a plugin with 17 skills (campaigns, creatives, brand, a Peruvian tax module and others). Its manifesto says it was designed for "one person operating a company with agents", and it discarded on purpose what serves larger teams.
- **A company brain** stores what a company knows. Its plugin includes a source-verification skill (`verify-sources`) and a session wrap-up skill. People install it by hand, and not every team has one.

They overlap with team-os at a few points:
- decision records;
- incident postmortems;
- a skill named `revision`, which reviews a work unit, not code;
- the methodology format;
- secret-protection hooks;
- source verification.

Every installed skill adds its description to every session, up to 1,536 characters each (`code.claude.com/docs/en/skills.md`, consulted 2026-12-20).

## Decision

The three tools answer different questions and are independent. None requires installing another:
- empresa-os: how the company operates;
- the brain: what the company knows;
- team-os: how the engineering team works with agents.

When they coexist, they recognize each other:

| Overlap | Resolution |
|---|---|
| Decision records | team-os defines the technical decision record of a code repository with the same format as empresa-os. In a repository that already follows empresa-os, records go to its decisions area |
| Incidents | team-os covers the technical response: detect, contain, mitigate, roll back, communicate. Its postmortem uses the same format as empresa-os, and goes to the empresa-os incidents area when the company uses it |
| Naming | Code review gets a name distinct from empresa-os `revision` |
| Methodology format | team-os methodologies use the empresa-os archetype: gate, steps with who and how each is verified, known traps, criteria, outputs |
| Secrets | team-os ships its own hook, plus gitleaks in pre-commit and CI. If both plugins are installed, both hooks run, and whichever finds something blocks |
| Verifying a source | team-os does not repeat the brain's protocol. It keeps a short principle, "the code and the running system rule over documents", and each methodology defers to `verify-sources` when the brain is installed |
| Closing a session | team-os closes the technical work. The brain saves what was learned, if it is installed |

The three formats copied from empresa-os (decision record, methodology, postmortem) carry a note with their origin and the empresa-os version they come from.

## Alternatives considered

### Make team-os a module of empresa-os
Why not: every engineer would install all of empresa-os and carry its skill descriptions in every session, and empresa-os is built for one person while team-os is built for a team.

### Put team-os inside the brain's plugin
Why not: the brain's engine is private, and team-os is public. The brain is about knowledge, not about how work is done.

### Hard plugin dependencies on the other two
Plugin dependencies are technically possible. Why not: it brings the same unused skill load, and team-os would not work for teams without a brain.

## Consequences

- **Good:** each tool installs and makes sense on its own, and a team picks only what it needs.
- **Bad:** three formats live as copies. When empresa-os changes one, the change has to be brought over by hand. The origin note makes the drift visible.
- **Ties us to:** keeping the copied formats in sync, and a distinct name for code review.

## How we will know it was wrong

Teams that use two of the tools get conflicting instructions on the same topic, or the copied formats drift without anyone noticing.
