# 0025. Redact accepted records that hold data that must not be public

- **Status:** accepted
- **Date:** 2026-12-21
- **Decider:** Daniel Rivas Pareja

## Context

Rule 3 of [`AGENTS.md`](../../AGENTS.md) says an accepted decision record is never edited, and a new record supersedes it. That keeps the history of decisions honest.

[ADR 0024](0024-build-each-company-instance-from-an-inventory-with-role-bundles-and-a-pinned-public-core.md) makes the core public. A review before publishing found that some accepted records, and older versions of other files, described a company's internal setup in more detail than a public repository should. Rule 1 says no real data goes in. A superseding record would not help, because the original text would stay in place.

## Decision

1. **Rule 3 gets one exception.** An accepted record MAY be edited to remove data that must not be public, as long as:
   - the decision itself does not change;
   - the record says so at its end: "Redacted on YYYY-MM-DD under ADR 0025: wording changed to remove data that must not be public. The decision is unchanged."
2. **The same wording reaches the git history.** Before the repository is published, the history is rewritten so older commits carry the same wording. That includes commit messages.
3. **A backup of the old history stays local, outside the repository,** and is deleted once the published history is confirmed.

## Alternatives considered

### Supersede the records with new ones
Why not: the original text stays in the superseded record, in public.

### Publish a new repository with a single commit
Why not: it loses the step-by-step history of how each decision was reached, which is part of the record.

### Publish as is
Why not: it breaks rule 1.

## Consequences

- **Good:**
  - The decisions and their reasoning stay.
  - What must not be public is gone, from the files and from the history.
- **Bad:**
  - Rewriting the history changes every commit id.
  - Old ids in CI logs no longer match the history.
- **Ties us to:** marking every redaction, and using it only for data that must not be public.

## How we will know it was wrong

A redaction changes what a decision says, or is used to rewrite a decision instead of superseding it.
