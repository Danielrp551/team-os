# 0031. Outside adopted repositories, guard credentials and the standard, and let a failure pass

- **Status:** accepted
- **Date:** 2026-12-21
- **Decider:** the maintainer
- **Supersedes:** [0030](0030-outside-adopted-repositories-guard-only-credentials-and-let-a-failure-pass.md). It also narrows [ADR 0026](0026-adopt-repositories-by-rescuing-first-at-two-levels-and-in-fleets.md) item 9 and [ADR 0028](0028-write-hooks-as-a-mod-and-the-validator-in-node-with-one-shared-reader.md), and fulfills [ADR 0027](0027-amend-the-standard-through-one-classified-recorded-flow.md).

## Context

- ADR 0030 decided that, outside adopted repositories, only a narrow credential guard acts, and that a failure there lets the call pass.
- ADR 0027 asks for a hook that answers "ask" "on any edit to a standard file at any level". ADR 0026 item 9 says hooks act only where the team-os block is, except the credential hook. The two could not both hold.
- **Known on 2026-12-21:**
  - The core's standard lives in the core repository, and a company's standard in its instance repository. Neither carries the team-os block, so a guard limited to adopted repositories would never see them.
  - Every file of the standard starts with a header that names its level, such as `Level: core · Prefix: TO · Owner: …`.
  - The validator's amendment checks already flag an unrecorded change in CI, after the fact. On GitHub Free a red CI does not stop a merge.
  - The company's standard governs every project, and the people who share the company's accounts can edit it.

## Decision

Outside adopted repositories, two guards act: the narrow credential guard of ADR 0030, and the standard guard, which asks before an edit to any file whose first lines are the standard's header. When either fails there, the call passes. Inside adopted repositories, every guard still refuses when it fails, and the standard guard also covers the project standard's path, the team-os block and `.team-os/adoption.json`.

## Alternatives considered

### Ask only in adopted repositories
Why not: the company's and the core's standards would be covered only by a CI check that runs after the edit and does not stop a merge. The level that governs every project would have the weakest guard.

### Give the core and instance repositories a marker of their own
Why not: it adds a contract and a step to `create-instance` to reach the same result the header already gives.

## Consequences

- **Good:** an edit to the standard at any level puts a person in the loop before it happens, as ADR 0006 and ADR 0027 intended.
- **Bad:** every edit to the company's or the core's standard shows a dialog, legitimate amendments included. Outside adopted repositories, a failing standard guard is absent until someone reads the debug log.
- **Ties us to:** the standard's header as the mark of a standard file. Changing the header's format means changing the guard in the same change.

## How we will know it was wrong

- People turn the plugin off, or answer the dialog without reading it, because amendments ask too often.
- Or a file that is not part of the standard starts with the header and is asked about.
