# 0010. Name the project team-os

- **Status:** accepted
- **Date:** 2026-12-20
- **Decider:** Daniel Rivas Pareja

## Context

The name is typed every time someone invokes a skill by hand, because plugin skills are called as `/plugin:skill` (`code.claude.com/docs/en/skills.md`). It also names the repository, the marketplace and the company instances.

Checks run on 2026-12-20:

| Candidate | GitHub | npm | Existing products or marks |
|---|---|---|---|
| `team-os` | Free under the author's account. Small "teamos" projects exist, with 1 to 6 stars | Free | "TeamOS" is a commercial team-management app by TMS Global (Australia). "AI Team OS" is a multi-agent orchestration plugin for Claude Code, with 378 stars |
| `engineering-os`, `eng-os` | Crowded with unrelated repositories | Taken | none checked |
| `ayni` (Quechua for reciprocal work among members of a community) | Small repositories, one an AI-agent protocol with 7 stars | Taken | An aggregator lists "AYNI-BRIGADE" as registered in the US in class 42 (software), not confirmed at the USPTO. "AYNI" is registered in Peru for clothing (class 25) |
| `minka` (Quechua for communal work) | none checked | none checked | A Bogotá payments fintech that raised USD 24M in 2022 |

## Decision

The project is called **team-os**. It is a neutral name, with "By Ruki" attribution in the README, as empresa-os does.
- Company instances are named `<company>-team-os`.
- The first line of every description says the project is for the human engineering team: "How an AI-first engineering team works with coding agents".

## Alternatives considered

### ayni
Why not: it needs its meaning explained, does not form a family with empresa-os, and would need trademark checks in Peru and the US before launch.

### engineering-os
Why not: long to type, taken on npm, and no clearer.

### minka
Why not: an established fintech uses the name.

### A "ruki-" prefix
Why not: a company's engineering standard would depend on a tool named after the author's startup. A neutral name with attribution gives the same visibility without that friction.

## Consequences

- **Good:** short to type, and it pairs with empresa-os as a family: one tool to operate a company, one for its engineering team.
- **Bad:** the name is generic and crowded. Searches for "team os claude code" surface multi-agent tools first. If the name were ever registered as a mark, the existing "TeamOS" product could be an obstacle; this was not checked legally.
- **Ties us to:** the plugin name, which users type and which instances reference. Renaming later needs the marketplace's rename support and coordinated updates.

## How we will know it was wrong

People keep confusing team-os with multi-agent orchestration tools, or a trademark conflict appears.
