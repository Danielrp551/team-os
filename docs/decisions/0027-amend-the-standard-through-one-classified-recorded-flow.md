# 0027. Amend the standard through one classified, recorded flow

- **Status:** accepted
- **Date:** 2026-12-21
- **Decider:** Daniel Rivas Pareja

## Context

Several records already set how the standard may change:
- [ADR 0006](0006-protect-a-company-standard-with-an-amendment-flow.md): an amendment flow, a hook and detection, because GitHub Free cannot enforce reviews;
- [ADR 0014](0014-one-owner-approves-what-binds.md): one owner approves what binds, and anyone may add a rule in `warn`;
- [ADR 0021](0021-write-each-rule-as-a-block-with-strength-state-and-a-ratchet.md): amendments by class, promotion with a guard, re-freezing as a loosening;
- [ADR 0025](0025-redact-accepted-records-that-hold-data-that-must-not-be-public.md): redaction.

What was missing is the methodology that carries a change from request to release.

**Facts:**
- The first adopting company's project standard (2026-10-27) marks amendments inline with the old text, keeps exceptions both in code and in a table, and requires a verifiable new rule to bring its guard.
- Claude Code's hooks documentation (consulted 2026-12-21): a `PreToolUse` hook can answer `"ask"`. The person then sees a prompt labeled with the plugin and the hook's reason. When no one can answer, as in a headless run, `"ask"` counts as a refusal.

## Decision

1. **The methodology is the skill `amend-standard`, for every level:** core, company and project.
2. **Classify first.** There are eleven classes:
   - editorial;
   - new rule;
   - tighten;
   - loosen;
   - change of meaning;
   - promote to `block`;
   - re-freeze debt;
   - exception;
   - variant;
   - retire;
   - redact.

   The class decides the evidence, the approver and the record. An unclear case between tightening and loosening is treated as loosening.
3. **Who approves follows ADR 0014.**
   - Anyone may make an editorial fix, add a rule in `warn`, or tighten a rule in `warn`. The reviewer confirms that an editorial fix keeps the meaning.
   - Everything else needs the owner of that level.
4. **The approval is recorded verbatim,** with the approver as declared.
5. **Each level delivers its own way:**
   - the core as a release, which instances pick up through `core.lock`;
   - a company as an instance plugin version;
   - a project as a pull request.

   People affected get a short note.
6. **Proposals go upward:** from project to company to core. A proposal to the public core carries no company data, and is posted only after asking.
7. **Two enforcers, still to build:**
   - a hook that answers `"ask"` on any edit to a standard file at any level;
   - a CI check that turns red when a change to a standard file lacks a dated history line, or lacks the approver its class requires.

## Alternatives considered

### Leave the CI check as a warning only
Why not: a red check is the one signal nobody misses. On GitHub Free it still does not block a merge, so it informs, and does not enforce.

### Require the owner for editorial fixes too
Why not: it makes the owner a bottleneck for wording. The reviewer's comparison of meaning, with the rule that an unclear case is a loosening, covers the risk.

### Let the hook deny edits to the standard outright
Why not: legitimate amendments are edits too. `"ask"` puts a person in the loop without blocking the flow.

## Consequences

- **Good:**
  - Every change is classified, approved by whom it should be, and recorded.
  - "Remove that rule, it gets in my way" no longer passes silently.
- **Bad:**
  - Every change carries some ceremony, even a small one.
  - The hook and the CI check are still to build.
- **Ties us to:** the eleven classes, the history line formats, and the pull request section for an amendment.

## How we will know it was wrong

Changes reach the standard without a history line and CI does not catch them, people route around the flow because it feels heavy, or the owner becomes the bottleneck the approval model was meant to avoid.
