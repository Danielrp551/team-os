# The instance's layout and manifests

Names below use an invented company, Acme. Replace them with the company's names when you build its instance.

## The marketplace

`.claude-plugin/marketplace.json` lists:
- the core, pinned by `sha`;
- the company plugin;
- one bundle per role;
- the bundle with everything.

```json
{
  "name": "acme-team-os",
  "owner": { "name": "Acme" },
  "description": "Acme's team-os: the public core pinned to a commit, Acme's own layer, and bundles by role.",
  "plugins": [
    {
      "name": "team-os",
      "source": {
        "source": "git-subdir",
        "url": "Danielrp551/team-os",
        "path": "plugins/team-os",
        "sha": "<the full 40-character commit of the core release>"
      }
    },
    { "name": "acme", "source": "./plugin" },
    { "name": "acme-backend", "source": "./bundles/backend" },
    { "name": "acme-frontend", "source": "./bundles/frontend" },
    { "name": "acme-data", "source": "./bundles/data" },
    { "name": "acme-all", "source": "./bundles/all" }
  ]
}
```

- `git-subdir` takes `url`, `path`, `ref` and `sha`. With a `sha`, Claude Code checks out that exact commit, and installs only that subdirectory with a sparse checkout (`plugins/marketplace-reference`, consulted 2026-12-21).
- **A skill kept in a repository that is not a plugin,** such as a team tool's own `skills/` folder, can be listed without copying it: a `git-subdir` source whose `path` is that folder, and `"skills": ["./"]` in the entry. The entry is the manifest when the folder has no `plugin.json` (`plugins/marketplace-reference`; tested on Claude Code 2.1.358, 2026-12-26).
- A tool from a third party that every role needs can be listed here the same way, pinned by its own `sha`. That avoids a cross-marketplace dependency.
- If a bundle must depend on a plugin from another marketplace, add that marketplace's name to `allowCrossMarketplaceDependenciesOn` in this file. Without it, the dependency is not installed (`plugins/dependencies`).

## The company plugin

`plugin/.claude-plugin/plugin.json`:

```json
{
  "name": "acme",
  "version": "0.1.0",
  "description": "Acme's layer on team-os: its standard, declarations, incident runbook and code patterns.",
  "dependencies": ["team-os"]
}
```

- **`team-os` goes without a version.**
  - A version range, such as `{"name": "team-os", "version": "^0.1"}`, is resolved against release tags in the core's repository. It installs the commit of the tag, not the `sha` this marketplace pins.
  - Without matching tags, the install fails (test run on Claude Code 2.1.353, 2026-12-21).
- **The version of `acme` goes up with every change.** Claude Code keeps each person on the copy they have until that string changes (`plugins/host-marketplace`).
- **Add the tools everyone needs to `dependencies`.**

## A role bundle

A bundle holds only a manifest (`plugins/dependencies`, "Bundle plugins for a team"). `bundles/data/.claude-plugin/plugin.json`:

```json
{
  "name": "acme-data",
  "version": "0.1.0",
  "description": "Acme's tools for data and analysis work.",
  "dependencies": ["acme", "<a data tool listed in this marketplace>"]
}
```

`bundles/all/.claude-plugin/plugin.json` depends on every role bundle:

```json
{
  "name": "acme-all",
  "version": "0.1.0",
  "description": "Every Acme tool, for people who work across roles.",
  "dependencies": ["acme-backend", "acme-frontend", "acme-data"]
}
```

**Which bundle each person installs:**
- People who work across roles install `acme-all`.
- A person who only analyzes data installs `acme-data`.
- Every bundle brings `acme`, and `acme` brings `team-os`.

## The skill budget

Every installed skill adds its description to every session. The listing gets 1% of the context window by default, and when it passes that budget, Claude Code drops the descriptions of the least-used skills first (`skills` and `settings`, consulted 2026-12-26). team-os alone takes about 1,874 tokens, against about 2,000 at a 200k window. So the onboarding raises `skillListingBudgetFraction` to `0.02` ([`onboarding.md`](onboarding.md), step 4). Before you add a tool to a bundle:
- count what it adds: `claude plugin details <name>@<marketplace>` gives each plugin's always-on tokens;
- in a test install, check that the listing still shows every description.

## `core.lock`

The instance's record of what it pins. Plain text, one field per line:

```
repository: Danielrp551/team-os
path: plugins/team-os
sha: <the 40-character commit>
version: <the core's plugin version at that commit>
pinned: <YYYY-MM-DD>
by: <the pull request that pinned it>
```

The `sha` in `core.lock` and the one in `marketplace.json` must match. The CI checks it ([`keeping-current.md`](keeping-current.md)).

## The rest of the repository

| Path | What it holds |
|---|---|
| `plugin/standard/declarations.md` | The company declarations, from the core's template |
| `plugin/standard/<area>.md` | Company rules, in the core's rule format |
| `plugin/runbook/incident-runbook.md` | The incident runbook, from the core's template |
| `plugin/patterns/` | Code patterns, each with a reference example |
| `plugin/skills/` | Company skills, only for processes the company has already run |
| `docs/inventory.md` | What the inventory found, with sources and dates. Private |
| `docs/decisions/` | The instance's decision records, starting with `0001-adopt-team-os.md` |
| `STATUS.md` | Where the instance stands, and its open questions with dates |
| `README.md` | How to install, how to update, and the onboarding checklist |
| `.github/workflows/validate.yml` | `claude plugin validate`, the core's validator, the `core.lock` match, and the update check |
