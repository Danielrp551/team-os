# Scripts

Code here is in English ([ADR 0009](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0009-write-agent-facing-content-in-english.md)). It is plain JavaScript with no npm dependencies ([ADR 0028](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0028-write-hooks-as-a-mod-and-the-validator-in-node-with-one-shared-reader.md)).

## The validator

`validate.mjs` checks the standard, the links of a repository's documents, the plugins a marketplace lists (their version and their skills' frontmatter), against a base, that every change to a rule carries its record, a company instance (its declarations, `core.lock` and incident runbook), and an adopted repository (its team-os block, settings, exceptions and debt) ([the initiative](https://github.com/Danielrp551/team-os/blob/main/docs/initiatives/validator/STATUS.md)).

```
node ${CLAUDE_PLUGIN_ROOT}/scripts/validate.mjs [<path>] [--base <ref>] [--format text|json] [--write-index] [--today YYYY-MM-DD]
```

- **`<path>`:** the repository to check, the current folder by default.
- **`--base <ref>`:** what changes are compared with, for the checks that need it, such as "the plugin changed, so its version must be higher". The comparison starts from the merge base of `<ref>` and `HEAD`. Without the option:
  - inside pre-commit, the staged changes are compared with what was already pushed;
  - inside GitHub Actions, with the base of the event, which needs `fetch-depth: 0`;
  - anywhere else, those checks are skipped, and the run says so.
- **`--format json`:** the findings as JSON, for tools.
- **`--write-index`:** writes `index.json` next to each standard's area files. It is the only option that writes.
- **`--today`:** fixes the date for checks that compare dates.

**Exit codes:** 0 with no errors, 1 with errors, 2 for a broken run.

A finding on a rule takes that rule's state: a warning in `warn`, an error in `block`. A finding on a team-os format or record is always an error.

| Folder | What it holds |
|---|---|
| `validate.mjs` | The runner: options, files, git, severity, output |
| `checks/` | One module of checks per scope. Each check has a stable id |
| `../lib/` | The reader: pure functions for markdown, rule blocks, frontmatter, declarations and `core.lock`, shared with the hooks |

**In a company repository** it runs through pre-commit, with the hook `team-os-validator` of this repository, and through the reusable workflow `.github/workflows/team-os-validate.yml`, both pinned to the commit in the instance's `core.lock` (`adopt-repo/references/repo-files.md`).

It needs Node 22 or later. The tests live outside the plugin, in `tests/validator/` of the team-os repository.
