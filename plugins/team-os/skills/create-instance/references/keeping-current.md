# Testing and keeping the instance current

## Test before rollout

Run this on the local instance, before any push. It uses an isolated configuration directory, so nobody's real setup changes.

1. **Validate:** `claude plugin validate .` at the instance root, and on `plugin/` and each `bundles/<role>/`.
2. **Install in isolation.** Point `CLAUDE_CONFIG_DIR` at a new, empty folder, then run:

   ```
   claude plugin marketplace add ./
   claude plugin install <company>-all@<company>-team-os --scope user
   claude plugin list
   ```

   `plugin list` shows every plugin the bundle brings. `team-os` is at the `sha` in `core.lock`.
3. **Load.** A short headless session, with the same `CLAUDE_CONFIG_DIR`, lists the team-os skills and the company's.
4. **Clean up.** Delete the isolated folder.

`claude plugin validate` reads only local files. A wrong remote `url` or `path` shows up only at install, which is why step 2 matters (`plugin-marketplaces`, consulted 2026-12-21).

## What the CI checks

`.github/workflows/validate.yml` runs on every push and pull request. If the organization's Actions do not run, for example because its billing is blocked, pre-commit is the gate: gitleaks and the core's validator, through the core's `.pre-commit-hooks.yaml` with `rev` at the `sha` in `core.lock`. Record it in the instance's `STATUS.md`. The workflow checks:

| Check | Fails when |
|---|---|
| `claude plugin validate` | A manifest is malformed |
| The core's validator | A declaration, rule or exception breaks the core's format |
| `core.lock` against `marketplace.json` | The two `sha` values differ |
| The company plugin's version | `plugin/` changed and its `version` did not |
| Core update | **Warns, does not fail,** when the core has a release newer than the pinned one |

The update check follows the same idea as `cruft check` and `copier check-update`: compare the recorded commit with the template's latest release, and report when they differ.

## Updating the core

1. **Read the core's `CHANGELOG.md`** between the pinned version and the new one. Look for:
   - changed rules;
   - new declarations the company must make;
   - renamed skills.
2. **Open a pull request** that changes only the `sha` in `marketplace.json` and in `core.lock`, plus whatever the changelog requires, such as a new declaration.
3. **Check that the core's `version` changed** between the two commits. If it did not, nobody would receive the update. Report it to the core's maintainer instead of pinning.
4. **Run the isolated install test** above at the new `sha`.
5. **The owner approves and merges.** People receive it through their automatic update, or by updating by hand ([`onboarding.md`](onboarding.md)).

Never edit the core inside the instance. A change the company needs in the core is proposed to the core.
