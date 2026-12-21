# 0023. Declare choices in the instance and in each repository's team-os block

- **Status:** accepted
- **Date:** 2026-12-21
- **Decider:** Daniel Rivas Pareja

## Context

The core standard leaves about 25 choices to each company or project. They are spread across its eight areas and five skills. Examples:
- the branch model;
- where tests may run;
- the forbidden market literals;
- where tickets live;
- the incident runbook;
- the toolbox;
- the LLM providers.

The skills already look for them in two places: the company instance, and a "team-os block" in each repository's `AGENTS.md`.

**Facts:**
- In the first adopting company, the agent instruction files of its repositories had diverged ([ADR 0007](0007-limit-v1-to-standard-methodologies-tools-and-instance-template.md)).
- The verification policy differs between projects. One project of the first company forbids local test runs (project standard, 2026-10-27), while the second adopting team runs a local gate before every commit.
- Agents load `AGENTS.md` in every session ([ADR 0005](0005-make-agents-md-the-single-instruction-file.md)).

## Decision

1. **Ten declarations, grouped by subject,** as rules TO-DCL-1 to TO-DCL-10 in `standard/declarations.md`:
   - the standard;
   - languages;
   - git;
   - where work lives;
   - the verification policy;
   - production;
   - what feeds the guards;
   - the toolbox;
   - LLM providers;
   - review.
2. **Company declarations** live in `standard/declarations.md` in the instance plugin, as markdown with fixed labeled fields, which skills read and the validator and hooks parse.
3. **Project declarations** live in a short team-os block in the repository's `AGENTS.md`, between `team-os:begin` and `team-os:end` markers, holding only what the project changes. Everything else is inherited from the company.
4. **Templates:** `templates/instance/declarations.md` and `templates/repo/agents-block.md`.
5. **Every declaration is a MUST.** The rule that reads it cannot work without it. The validator will check that each one is present.

## Alternatives considered

### A YAML descriptor per repository, like Backstage's `catalog-info.yaml`
Why not: a validator parses it well, but agents do not load it. It would be a third source next to `AGENTS.md` and the instance.

### Everything in each repository's `AGENTS.md`
Why not: company choices would be repeated in every repository and drift apart, which is the problem the first adopting company has today.

### One rule per choice
Why not: about 25 rules, most of them declared together, is too much detail to review.

## Consequences

- **Good:**
  - Each choice has one home.
  - Projects write only what differs.
  - Agents always see the project's block.
- **Bad:**
  - The labeled-field format must stay stable for the validator.
  - The team-os block competes for space in a file loaded every session, so it must stay short.
- **Ties us to:** the section names of the company declarations, and the block markers.

## How we will know it was wrong

Projects copy company declarations into their block, or the block grows past a screen, or agents miss a declaration that lives only in the instance.
