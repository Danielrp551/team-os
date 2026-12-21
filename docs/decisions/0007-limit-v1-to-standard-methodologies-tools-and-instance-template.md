# 0007. Limit v1 to the standard, the methodologies, the tools and the instance template

- **Status:** accepted
- **Date:** 2026-12-20
- **Decider:** Daniel Rivas Pareja

## Context

The research of 2026-12-20 found that methodologies packaged as skills already exist and are widely used ([research](../research/2026-12-20-how-teams-standardize-agent-work.md)). None of the open projects reviewed combines these four things:
1. normative rules with an enforcer and a debt that can only shrink;
2. a private company instance that consumes a public core pinned to a version;
3. a way to govern changes to the standard;
4. documentation for Spanish-speaking teams.

In the first adopting company:
- there was no common standard across repositories;
- decision records came in four different styles;
- agent instruction files had diverged;
- enforcement varied from one repository to another.

## Decision

v1 contains four pieces:

1. **The engineering standard.**
   - Each rule has an id that is never reused, the rule, why it exists with dated evidence, who enforces it, the frozen debt that may only shrink, exceptions and amendments.
   - Each rule warns before it blocks, and is promoted explicitly.
   - There are three levels: core, company and project. Each level can add rules and declare a variant of a rule above it, with a reason.
   - The core ships a generic base. Anything that is a company's own choice, such as the language of code, is declared by the company, not fixed by the core.
2. **Methodologies as skills.**
   - Resolve an issue, build a system, run an analysis, review code and handle an incident.
   - Plus three that make team-os work: amend the standard, adopt team-os in a repository, and create a company instance.
   - The list is open: new ones are proposed when needed.
3. **Enforcement tools.** The Claude Code plugin (skills, subagents and hooks), the validator, and a CI template.
4. **The instance template.** Company instances are built from it, outside this repository.

## Alternatives considered

### Methodologies only, like superpowers
Why not: it would not give teams what they lack most, a common standard that is actually enforced. It would also compete with very large projects on their own ground.

### Standard only, like Agent OS
Why not: it leaves out the methodologies the teams asked for.

### Include infrastructure for background agents
Background coding agents of the kind Stripe, Spotify and Cloudflare built. Why not now: that infrastructure was built by platform teams at large companies, far beyond what a team of about a dozen needs today.

## Consequences

- **Good:** v1 targets the gap the research found, and what the first teams are missing.
- **Bad:** several useful things wait for later. These are out of v1 but not ruled out:
  - background-agent infrastructure, LLM proxies, MCP portals and metrics dashboards;
  - per-agent adapters;
  - rolling out managed settings.
- **Ties us to:** maintaining a standard as well as methodologies, which is more than either alone.

## How we will know it was wrong

The first teams adopt the methodologies but ignore the standard, or the standard ends up enforced by nothing.

---

Redacted on 2026-12-21 under [ADR 0025](0025-redact-accepted-records-that-hold-data-that-must-not-be-public.md): wording changed to remove data that must not be public. The decision is unchanged.
