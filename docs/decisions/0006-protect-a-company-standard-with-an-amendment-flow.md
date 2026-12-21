# 0006. Protect a company standard with an amendment flow and detection

- **Status:** accepted
- **Date:** 2026-12-20
- **Decider:** Daniel Rivas Pareja

## Context

A standard says how everyone works. If anyone can change it unreviewed, it stops being a standard.

On paid GitHub plans, the usual protection works like this: no direct pushes to the main branch, every change through a pull request, approval by an owner listed in `CODEOWNERS`, and CI green. On GitHub Free, private repositories get none of this. Branch restrictions exist "in public repositories owned by a GitHub Free organization and in all repositories owned by an organization using GitHub Team or GitHub Enterprise Cloud" (GitHub Docs, "About protected branches", consulted 2026-12-20). The first adopting company measured the same thing in another private repository: `CODEOWNERS` was ignored there.

Two more facts shape the design:
- An account may be shared by several people. Then a commit does not say who made it, and repository permissions do not separate anyone.
- Every change to the standard will be made through a coding agent, whether Claude Code or another.

## Decision

Because every change goes through an agent, the protection is placed in the agent's path, with a safety net behind it:

1. **An "amend the standard" skill.**
   - It asks for the reason and the evidence.
   - It writes the change with an amendment mark: date, decision, who approved it, and who asked for it, as declared, since the account does not say.
   - It opens a pull request. It never pushes to main.
2. **A hook.** It blocks an agent from editing the standard outside that flow, and points it to the skill.
3. **A CI check.** It verifies that every change to the standard carries its amendment record.
4. **A detection check.** It warns the owner when something reaches the standard without the flow, which covers anyone working without team-os installed.

When the company moves to a paid GitHub plan, branch protection and `CODEOWNERS` are added on top.

## Alternatives considered

### Convention and CI only
This is what the company brain does. Why not: nothing stops an agent that follows a loose instruction such as "remove that rule, it gets in my way".

### Pay for GitHub Team now
Why not now: the company is not on a paid plan yet. It stays the natural next layer.

### Restrict write access to the standard's repository
Why not: when people share an account, permissions separate no one.

## Consequences

- **Good:**
  - It works on GitHub Free, today.
  - The usual failure, an agent quietly editing a rule, is blocked where it happens.
  - Nothing reaches the standard silently.
- **Bad:**
  - Who approved and who asked are declared, not proven.
  - Someone working without team-os can still push. Detection catches it after the fact; it does not prevent it.
- **Ties us to:** the amendment skill, the hook and two checks, which must be maintained.

## How we will know it was wrong

Changes reach the standard without an amendment record and the detection does not flag them, or the flow is bypassed often enough that the record stops being trusted.

---

Redacted on 2026-12-21 under [ADR 0025](0025-redact-accepted-records-that-hold-data-that-must-not-be-public.md): wording changed to remove data that must not be public. The decision is unchanged.
