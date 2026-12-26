# The team-os plugin

Everything in this directory reaches the machine of every person who installs team-os. Claude Code copies only the plugin directory, so anything an agent needs at work has to live here ([ADR 0011](../../docs/decisions/0011-ship-everything-the-agent-needs-inside-the-plugin.md)). Keep it lean.

| Folder | What goes there | State |
|---|---|---|
| `standard/` | The core engineering standard: the rule format, the three levels and the generic base | `README.md` (levels, principles, areas), `rule-format.md` and `working-method.md` written; the nine areas to be written |
| `skills/` | One folder per methodology, with `SKILL.md` and `references/`. A skill *is* its methodology | `resolve-issue`, `build-system`, `review-code`, `run-analysis`, `handle-incident`, `create-instance`, `adopt-repo` and `amend-standard` accepted; the rest one at a time |
| `agents/` | Subagents | `reviewer` and `validator` (read-only, used by `review-code`) |
| `hooks/` | `hooks.json` and the deterministic guards: secrets, and editing the standard outside the amendment flow | to be written |
| `evals/` | Cases for `claude plugin eval`: the activation suite, which checks that requests in Spanish reach the right skill | `activation/` written |
| `scripts/` | The validator and the scripts the hooks run. Code is in English | to be written |
| `templates/` | What a repository (`repo/`), a company instance (`instance/`) and documents (`documents/`) start from | `documents/initiative/` written; the rest to be written |

## Install

An individual installs the core with:

```
claude plugin marketplace add Danielrp551/team-os
claude plugin install team-os@team-os --scope user
```

These two commands were checked on 2026-12-21 against the public repository, from an empty configuration without credentials.

Companies install their own plugin from their instance instead, and the core comes with it as a dependency ([ADR 0012](../../docs/decisions/0012-distribute-through-a-company-marketplace.md)).

## Conventions

Skills refer to files here through `${CLAUDE_PLUGIN_ROOT}`, for example `${CLAUDE_PLUGIN_ROOT}/standard/testing.md`.

Bump `version` in `.claude-plugin/plugin.json` with every change to this directory. Without a new version, no one receives the change.
