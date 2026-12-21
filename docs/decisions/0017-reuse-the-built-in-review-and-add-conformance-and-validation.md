# 0017. Reuse the built-in code review, and add conformance, risk lenses and validation

- **Status:** accepted
- **Date:** 2026-12-21
- **Decider:** Daniel Rivas Pareja

## Context

Both `resolve-issue` and `build-system` call for an independent review, and they used a generic read-only reviewer until this methodology existed.

**What Claude Code already offers** (`code.claude.com/docs/en/code-review-local.md` and `code-review-customize.md`, consulted 2026-12-21):
- A built-in `/code-review` that works on any plan and runs as a subagent with its own context.
- It finds correctness bugs and, from `medium` effort, violations of `CLAUDE.md`.
- It hides nits and pre-existing bugs by default on recent models.
- It follows the root `REVIEW.md` of the default branch, from v2.1.333.
- It posts comments only with `--comment`.
- The managed service, for Team and Enterprise plans, reads the same `REVIEW.md`. On an unprotected default branch, it ignores the instructions that lower a severity, exclude paths or cap nits.

**What the research found** ([research](../research/2026-12-21-code-review-prior-art.md)):
- Precision comes from telling the reviewer what *not* to report.
- Validating each finding with an independent reader cuts the noise (Anthropic's `code-review` plugin, Compound Engineering).
- Requiring a demonstration for each finding raised the share of pull requests with substantive comments from 16% to 54% at Anthropic.
- Risk tiers keep the cost bounded (Cloudflare).
- More bot comments are associated with lower average quality (arXiv 2604.24450, abstract only).

**What none of them covers:**
- reviewing against acceptance criteria with IDs;
- reviewing against a standard in three levels whose rules have ids;
- a protocol for answering received comments that escalates to a person.

**The real practice.** The first adopting company records an independent read-only review as a table: each finding, and what was done with it.

## Decision

1. **The built-in `/code-review` is the correctness lens, used as it is.** team-os does not rebuild a bug finder. `max` and `ultra` are used only when the person asks.
2. **team-os adds its own lenses**, run by a read-only `reviewer` subagent that receives the lens as a parameter:
   - conformance: acceptance criteria by ID, the standard's rules by id, test coverage of each criterion, and evidence;
   - for sensitive changes, risk lenses: data and migrations, contracts and concurrency.

   Security goes to the built-in `/security-review`.
3. **Every finding is validated** by an independent read-only `validator` subagent before it is reported. "Not disproved" is not "confirmed".
4. **Three levels by risk:** trivial, normal and sensitive. The sensitive level requires a human review by someone who knows the area.
5. **One report format,** in the existing table form: findings with what was done, a verdict per criterion, doubts, pre-existing bugs, at most five nits, and a verdict. Blocking findings need a demonstration.
6. **The review never approves, merges or posts** unless the person asks.
7. **Four modes:** before your own pull request, someone else's pull request, answering received comments, and a spec or a plan.
8. **A `REVIEW.md` per repository,** written when the repository adopts team-os, calibrates both the built-in review and the managed service. Because it is read from the default branch, a pull request cannot change the rules it is reviewed with.
9. **A new team-os lens starts in shadow mode:** it reports, and does not block.

## Alternatives considered

### Write a team-os bug finder
Why not: it would compete with a built-in review that already filters well and is maintained by Anthropic.

### Seven specialist reviewers, like Cloudflare
Why not: built for a scale of tens of thousands of reviews. For a team of about a dozen, two generic subagents with a lens parameter cost less and need less upkeep.

### Post findings on the pull request by default
Why not: it is an outward action, and more bot comments are associated with lower quality.

### Rely only on `REVIEW.md` for exclusions and the nit cap
Why not: on GitHub Free private repositories the default branch cannot be protected, so the managed service would ignore them. The team-os review applies them itself.

## Consequences

- **Good:**
  - Correctness comes from a maintained tool.
  - Conformance and risk come from team-os, which knows the criteria and the standard.
  - Every reported finding has been checked twice.
  - Cost scales with risk.
- **Bad:**
  - Every review spends from the plan's usage, and three subagent calls or more per normal review add up across a team.
  - The sensitive level depends on a person who knows the area, often the same one.
  - The built-in review's internals are not documented, so it can change without notice.
- **Ties us to:** the built-in `/code-review` interface and the `REVIEW.md` format.

## How we will know it was wrong

Validated findings are routinely declined as wrong, or reviews miss bugs that reach production at a rate the team notices, or review cost becomes a reason to skip reviews.

---

Redacted on 2026-12-21 under [ADR 0025](0025-redact-accepted-records-that-hold-data-that-must-not-be-public.md): wording changed to remove data that must not be public. The decision is unchanged.
