# Delivering the change at its level

| Level | Where the change lands | How it is released | How it reaches people |
|---|---|---|---|
| **Core** | `plugins/team-os/standard/` in the public team-os repository | A pull request with a `CHANGELOG.md` entry and a new plugin version. Without the version bump, nobody receives it | Each company instance updates its `core.lock` in its own pull request (`${CLAUDE_PLUGIN_ROOT}/skills/create-instance/references/keeping-current.md`) |
| **Company** | `plugin/standard/` in the company instance | A pull request in the instance, with a new company plugin version | Each person's plugin update, automatic or by hand |
| **Project** | The project standard path that the repository's team-os block declares | A pull request in the repository | Everyone who works on that repository |

## When a declaration changes

If the change touches a declaration (`${CLAUDE_PLUGIN_ROOT}/standard/declarations.md`), the repositories that hold it in their team-os block are updated by running `adopt-repo` again. It rewrites only the block, between its markers.

## The note to the people affected

Short, in the language the company declares:
- what changed;
- why;
- from when;
- what they must do, if anything.

Send it through the channel the company declares, after the change is merged and released.

## Proposing a change to the core

1. **Rewrite the evidence in general terms.** No company name, client, repository, person, account or internal figure that identifies them. No security finding at all.
2. **Draft the issue or pull request** for the public team-os repository.
3. **Ask before posting it.** It is an outward action.
