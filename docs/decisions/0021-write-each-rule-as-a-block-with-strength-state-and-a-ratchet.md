# 0021. Write each rule as a block, with strength, state and a ratchet

- **Status:** accepted
- **Date:** 2026-12-21
- **Decider:** Daniel Rivas Pareja

## Context

[ADR 0007](0007-limit-v1-to-standard-methodologies-tools-and-instance-template.md) set the content of a rule:
- an id;
- the rule;
- why it exists;
- who enforces it;
- frozen debt;
- exceptions;
- amendments;
- warn before block.

This record decides the format.

**The first adopting company has two real formats.**
- **A project standard of about a hundred rules**, in wide tables with prefixed ids, a "why", an enforcer and the count of violations today. Amendments are written inline, exceptions are marked in the code and listed in a table, and guards must fail when blind.
- **A data team's standards.** Each has a version, principles, lifecycle steps, numbered hard rules that block a merge, a pull request checklist, the debt known at publication, and separate compliance audits per model.

**What the research found** ([research](../research/2026-12-21-standard-format-prior-art.md)):
- **Cloudflare:**
  - MUST and SHOULD under RFC 2119;
  - an id per claim that never changes;
  - an owner per domain;
  - rules that only flag until explicitly promoted to "enforced";
  - a machine-extracted index, because the full set no longer fit in context.
- **RFC 8174:** the keywords are normative only in capitals.
- **OWASP ASVS 5.0** renumbered even its unchanged requirements, which breaks every reference. It asks forks to keep "passing 4.1.1 means the same".
- **ArchUnit, ESLint bulk suppressions and Betterer** freeze existing violations in a versioned file that only shrinks. ArchUnit also fails a rule whose scan is empty.
- **Rust** makes a substantial change a new RFC, not an edit.
- **Claude Code's `.claude/rules/`** reads only the `paths` field.

## Decision

1. **One block per rule,** with fixed fields: Rule, Why, Strength, State, Enforced by, Applies to, Debt, Exceptions, Varies (for variants only), and History. Each area file opens with a header and the RFC 8174 sentence.
2. **Ids are `<prefix>-<AREA>-<n>`.**
   - The core uses `TO`. Each company and project declares its own prefix, and the validator prevents collisions.
   - An id is never reused or renumbered. A retired rule stays as a tombstone. Existing project ids may be kept.
3. **Two axes.**
   - **Strength:** MUST or SHOULD.
   - **State:** warn or block.

   A SHOULD never blocks. A MUST starts at warn, and moves to block only with the owner's approval, a date, and its guard in the same change.
4. **Enforced by** is one of: a named guard, a named hook, "to build", or review. A MUST is never enforced by nothing, and a guard fails when its scan is empty.
5. **Debt is a two-sided ratchet** in `.team-os/debt/<ID>.txt`.
   - The guard fails on a new violation, and on a listed entry that no longer violates.
   - The freeze is taken at promotion to block. Re-freezing is a loosening.
   - An entry may carry a due date.
6. **Exceptions** are marked in the code with `team-os-exception: <ID> reason=… decision=… until=…` and listed under the rule, and the two are cross-checked.
7. **Variants** declare `Varies: <ID>` with the reason. Stricter needs no approval, and looser needs the owner.
8. **Amendments by class:** editorial, tighten, loosen (the owner approves, and the old text is kept), and change of meaning (a new id). Every new rule carries dated evidence.
9. **The validator generates `index.json`** for agents and tools.
10. **Six core principles,** generalized from the existing project standard.
11. **Nine core areas:** WRK, GIT, COD, ARC, TST, SEC, OPS, LLM, DCL. Their rules are reviewed one area at a time.

## Alternatives considered

### Wide tables, as in the existing project standard
Why not: cells grow to several paragraphs, which makes them hard for people to read and for a validator to parse.

### Ids numbered by section
Why not: they break every reference the first time the document is reorganized, as ASVS 5.0 showed.

### A single state per rule
Why not: it mixes "required" with "a guard exists that blocks", and those two move at different times.

### Pure YAML or JSON for the rules
Why not: people and agents read structured markdown better. The JSON index is generated from the markdown, not written by hand.

## Consequences

- **Good:**
  - One format for every level, which people, agents and the validator all read.
  - Debt can only shrink, and promotion is explicit.
  - Ids stay stable, so violations and exceptions can be counted per rule.
- **Bad:**
  - Every rule needs every field filled in.
  - The ratchet and the index depend on a validator that is not built yet.
  - Existing standards in other formats coexist until they are migrated, or stay as they are.
- **Ties us to:** the field names, the id scheme, and the debt and exception file conventions, which the validator will rely on.

## How we will know it was wrong

Teams stop adding rules because the format feels heavy, or debt files grow anyway, or agents keep missing rules despite the index.
