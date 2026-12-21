# 0029. Record an exception to a higher level's rule in its marker and the decision it names

- **Status:** accepted («okey apruebo,procede», 2026-12-21)
- **Date:** 2026-12-21
- **Decider:** Daniel Rivas Pareja

## Context

[ADR 0021](0021-write-each-rule-as-a-block-with-strength-state-and-a-ratchet.md) records an exception in two places, and the validator cross-checks them:
- the marker in the code: `team-os-exception: <ID> reason="…" decision=<reference> until=<date / never>`;
- the rule's **Exceptions** field.

That works for a project's own rules. It does not work for a rule of the core or of the company:
- a project cannot edit those rules;
- a core rule is the same for every company, so its **Exceptions** field cannot list one project's files.

Building the validator's checks of an adopted repository (F5 of [the initiative](../initiatives/validator/STATUS.md)) made the gap visible.

## Decision

1. **For a project's own rule,** an exception stays in both places, the marker and the rule's **Exceptions**, cross-checked in both directions (EXC-03, EXC-04).
2. **For a rule of a higher level,** the second place is the decision record the marker names in `decision=`.
   - The marker must carry `reason`, `decision` and `until` (EXC-01).
   - Its id must be a rule the repository knows (EXC-02). A company id is accepted on its prefix, since the company standard is not in the repository.
   - Its date must not have passed (EXC-05).
3. **Debt follows the same line.** A debt file of a project rule must match the rule's **Debt** count (DEBT-03). A debt file of a higher level's rule is checked for growth and expiry only (DEBT-01, DEBT-02).

## Alternatives considered

### A file of exceptions in the project's standard
A `docs/standard/exceptions.md` listing every exception to higher rules, cross-checked with the markers.
Why not: one more file and format to keep. The decision record already holds the why, the who and the date, which is what an exception needs.

### A variant rule per exception
A project rule that varies the core rule for the excepted files.
Why not: variants change a rule for the whole project. An exception is local to a place, and a variant per file would bury the project's standard.

### Exceptions only in the code
Drop the second place for every level.
Why not: the project's own rules can list their exceptions, and listing them gives the owner one place to see them all.

## Consequences

- **Good:**
  - every exception is visible in the code and traceable to a decision;
  - the validator checks what it can see, offline.
- **Bad:**
  - an exception to a core rule has no list in one place. Finding them all takes a search for `team-os-exception:`.
  - A company id is only checked by its prefix.
- **Ties us to:** decision records that exist where `decision=` points. The validator does not open them.

## How we will know it was wrong

- Owners cannot answer "which exceptions do we have to the core" without a search, and that question comes up often.
- Markers point to decisions that do not exist.
