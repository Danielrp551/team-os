# The inventory

Read-only. Nothing is changed while you take it. Each finding carries its source (a file and its commit, a command and its output) and its date.

## What to read

| Subject | Where to look | Feeds |
|---|---|---|
| Repositories | The company's organization: which repositories exist, which are active, and who works on each | DCL-1, `adopt-repo` |
| Agent instructions | Each repository's `AGENTS.md`, `CLAUDE.md`, `.claude/`, and any folders for other agents (such as `.codex/` or `.opencode/`) | DCL-2 to DCL-5, and where they diverge |
| Existing standards | Normative documents in the repositories: their rules, ids, enforcers and debt | The company standard (step 6) |
| Decision records | Their folders and their styles | The first decision record, and the template to keep |
| Tools in use | The plugins, MCP servers and skills people already use | DCL-8, the toolbox |
| Git | Branch models, the branches that deploy, commit message habits, identities | DCL-3 |
| Verification | Where tests run in each project, and what is forbidden | DCL-5 |
| Production | Platforms, deploy and rollback procedures, alerts, past incident records | DCL-6, the runbook |
| Work tracking | Where tickets, initiatives, analyses and incidents live | DCL-4 |
| LLM features | Providers, models and the data they receive | DCL-9 |
| People | Who leads each area, and who knows each sensitive area | DCL-1, DCL-10 |

## How to write it

`docs/inventory.md`, in the language the company declares:

1. **What exists,** one section per subject above, with sources and dates.
2. **Where it diverges.** The same subject handled differently across repositories, such as tickets in two places or three styles of decision record.
3. **The gaps.** Each DCL declaration that the inventory does not answer, which becomes a question for the interview.

## What stays out

- **Credentials or tokens you come across.** Record that one was found, and where, and tell the owner at once. Never copy its value.
- **Security weaknesses.** They go to the owner, and to this private file at most. Never anywhere public.
- **Opinions about people.** Record roles and areas, not judgments.
