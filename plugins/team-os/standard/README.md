# The team-os engineering standard

How an engineering team that works through coding agents builds, tests, ships and operates software. It is normative: where it says MUST, that is a requirement for merging.

## Three levels

| Level | Where it lives | Prefix | Who approves changes |
|---|---|---|---|
| **Core** | This folder, inside the team-os plugin | `TO` | The team-os maintainer |
| **Company** | The company instance, in its plugin's `standard/` folder | Declared by the company | The owner of the company standard |
| **Project** | The project's repository, at the path its team-os block declares | Declared by the project | The project lead, or the company owner |

- Each lower level can add rules, and can declare a variant of a rule above it, with the reason.
- A stricter variant needs no approval. A looser one needs the owner's approval ([ADR 0014](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0014-one-owner-approves-what-binds.md)).
- The format every level uses is [`rule-format.md`](rule-format.md).

## Principles

The rules below follow from six principles:

1. **Measure before asserting.** No figure without the query that produced it, and no "fact" without the real record or the running system.
2. **One writer and one door per concept.** One table, one column, one normalizer, one clock.
3. **Data over constants.** Country, currency, time zone, language, brand and tenant come from data, never from a literal in the code.
4. **New is born in the standard; old is frozen and paid when touched.** Never a mass rename, and never new debt.
5. **Production is additive and authorized.** Expand before contracting, and act in production only with explicit authorization.
6. **Without an enforcer, a rule is only a document.** Every MUST names what enforces it.

## How to read it

- **Read the working method** ([`working-method.md`](working-method.md)) once. Every methodology follows it.
- **Then read the area** that matches the work at hand. Tools and agents can use the generated `index.json` instead of loading every file. The validator will produce it.
- **When two levels say different things,** the lower level's declared variant applies inside its scope. Anything undeclared follows the level above.

## Areas

| Code | Area | File | State |
|---|---|---|---|
| WRK | How a session works | [`work.md`](work.md) | 9 rules, accepted 2026-12-21 |
| GIT | Git | [`git.md`](git.md) | 9 rules, accepted 2026-12-21 |
| COD | Code | [`code.md`](code.md) | 9 rules, accepted 2026-12-21 |
| ARC | Architecture and data | [`architecture.md`](architecture.md) | 14 rules, accepted 2026-12-21 |
| TST | Testing | [`testing.md`](testing.md) | 10 rules, accepted 2026-12-21 |
| SEC | Security | [`security.md`](security.md) | 10 rules, accepted 2026-12-21 |
| OPS | Operations | [`operations.md`](operations.md) | 9 rules, accepted 2026-12-21 |
| LLM | Products that use LLMs | [`llm.md`](llm.md) | 8 rules, accepted 2026-12-21 |
| DCL | What each company and project declares | [`declarations.md`](declarations.md) | 10 declarations, accepted 2026-12-21 |

The rules of each area were reviewed with the maintainer, one area at a time, before they were accepted. The base holds 88 rules, all in `warn` until each is promoted with its guard.
