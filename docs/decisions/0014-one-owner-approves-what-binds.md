# 0014. One owner approves what binds; anyone can add a warn-only rule

- **Status:** accepted
- **Date:** 2026-12-20
- **Decider:** Daniel Rivas Pareja

## Context

[ADR 0006](0006-protect-a-company-standard-with-an-amendment-flow.md) defines how a change to a company standard is made and detected. This record decides who approves it.

In the first adopting company:
- no area had a confirmed owner in its knowledge registry;
- the company brain already works with a single owner, with no backup for now, and that owner covers the areas without an owner of their own.

At Cloudflare, each domain of the engineering standard has an owner, and a rule moves from flagging to blocking only when it is promoted (`blog.cloudflare.com/engineering-standards-enforcement`, 2026-08-04). Nobody wants a committee.

## Decision

| Level | Who approves | How |
|---|---|---|
| Core (team-os) | The author | It is a personal repository; outside contributions arrive as pull requests |
| Company instance | The owner of the company standard: the author, until someone else is named | The amendment flow opens a pull request; the owner approves it by merging, or by telling their agent |
| Project | Whoever leads the project, and the company owner until someone is named | The same flow, in the project's repository |

To keep the owner from becoming a bottleneck:
- **Anyone can add a warn-only rule** through the amendment flow. It takes effect without waiting, because it blocks no one.
- **The owner's approval is needed only** to promote a rule to blocking, to weaken or remove a rule, or to declare an exception.

The owner is data in the instance, not something fixed in code, and it changes through an amendment. When several people share an account, a commit does not say who approved, so the amendment mark records the approver as declared.

## Alternatives considered

### Owners per domain from day one
Why not: no one is named yet, so it would be structure without people. Per-project owners come in as they are named.

### A committee, or approval by several people
Why not: it is the bureaucracy the decider wants to avoid, for a team of about a dozen.

### No owner; anyone approves everything
Why not: then it is not a standard. "Remove that rule, it gets in my way" would go straight through.

## Consequences

- **Good:**
  - The standard grows with what the team learns.
  - The owner decides only what binds or loosens.
  - There is no committee.
- **Bad:** until other owners are named, everything binding goes through one person.
- **Ties us to:** two rule states (warn and block) and an explicit promotion step in the rule format.

## How we will know it was wrong

Warn-only rules pile up unread, or binding changes wait days for the owner.

---

Redacted on 2026-12-21 under [ADR 0025](0025-redact-accepted-records-that-hold-data-that-must-not-be-public.md): wording changed to remove data that must not be public. The decision is unchanged.
