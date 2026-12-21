# The rescue map

Every instruction that already exists gets a destination before anything is written. The map is a table in the adoption's working notes, and in the pull request description. The lead approves it at checkpoint 1.

## Where to look

- The repository's `AGENTS.md`, `CLAUDE.md`, `.claude/rules/`, `.claude/settings.json`, and the instruction files of other agents.
- **At full level,** the workspace folders above the repository. Claude Code loads `CLAUDE.md` files from every parent directory, and OpenCode loads `AGENTS.md` files up to the project root. A workspace file outside git reaches only the person who has it.

## Destinations

| The instruction is… | It goes to… |
|---|---|
| Already covered by a core rule | Removed, and the rule's id is linked from the project's instructions |
| True for the whole company | Proposed to the company standard, as an amendment. It stays in place, marked "proposed to the company", until the amendment is accepted |
| True for this project | The project standard, as a rule in the core's format, or the project's own part of `AGENTS.md` if it is guidance, not a rule |
| A declaration, such as where tickets live or how to test | The team-os block |
| One person's preference | That person's `CLAUDE.local.md` or their memory. Ask them; never move it on their behalf |
| Outdated, or contradicted by the code | Removed, with the lead's approval, and recorded in the pull request |
| A credential, or a security detail | Never copied. Reported to the owner privately |

## The table

| # | Where it is | What it says, in short | Destination | Approved |
|---|---|---|---|---|
| 1 | `CLAUDE.md`, line 12 | {{summary}} | {{destination}} | {{yes / no / changed}} |

## Workspace files outside git

The person who keeps them decides what happens to them. Propose, never delete:
- each rescued piece goes to its versioned level;
- the file keeps only what is personal, plus one line that points to the company instance.
