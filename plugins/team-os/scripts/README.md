# Scripts

Code here is in English ([ADR 0009](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0009-write-agent-facing-content-in-english.md)). It is plain JavaScript with no npm dependencies ([ADR 0028](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0028-write-hooks-as-a-mod-and-the-validator-in-node-with-one-shared-reader.md)).

## The validator

`validate.mjs` checks the standard and the links of a repository's documents. Later phases add the plugin, amendments, an instance and an adopted repository ([the initiative](https://github.com/Danielrp551/team-os/blob/main/docs/initiatives/validator/STATUS.md)).

```
node ${CLAUDE_PLUGIN_ROOT}/scripts/validate.mjs [<path>] [--format text|json] [--write-index] [--today YYYY-MM-DD]
```

- **`<path>`:** the repository to check, the current folder by default.
- **`--format json`:** the findings as JSON, for tools.
- **`--write-index`:** writes `index.json` next to each standard's area files. It is the only option that writes.
- **`--today`:** fixes the date for checks that compare dates.

**Exit codes:** 0 with no errors, 1 with errors, 2 for a broken run.

A finding on a rule takes that rule's state: a warning in `warn`, an error in `block`. A finding on a team-os format or record is always an error.

| Folder | What it holds |
|---|---|
| `validate.mjs` | The runner: options, files, git, severity, output |
| `checks/` | One module of checks per scope. Each check has a stable id |
| `../lib/` | The reader: pure functions, shared with the hooks |

It needs Node 22 or later. The tests live outside the plugin, in `tests/validator/` of the team-os repository.
