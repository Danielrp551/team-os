# F1 · standard · Done

## Where it runs

- **Branch `validator-f1`, since 2026-12-21 15:32 UTC:** CI green on Linux (Node 22 and 24) and Windows (Node 22), [run 50834846792](https://github.com/Danielrp551/team-os/actions/runs/50834846792).
  - The 51 tests took 4.8 seconds on Linux with Node 24.
  - The validator on this repository took 38 ms (Linux, Node 22), 54 ms (Linux, Node 24) and 86 ms (Windows): 87 rules, 135 link files, 0 errors.
- **On `main`, since 2026-12-21:** merged as a fast-forward to `31d7b9f` with the maintainer's approval («okey apruebo, procede y sige con f2»). CI green on `main`.
- **Roll back:** revert the merge commit. CI and pre-commit go back to the manifest check and gitleaks, and the plugin goes back to 0.0.21.

## What changed in behavior

- `node plugins/team-os/scripts/validate.mjs` checks the standard's format, `index.json`, and every link and anchor of the repository. It exits 0, 1 or 2.
- CI runs the validator's 51 tests and the validator itself on three runners. pre-commit runs the validator on every commit.
- `rule-format.md` writes the enforcer as `guard: <name>` and `hook: <name>`, and says which checks exist.
- The spec's "Changes" table records it.

## What remains

- F2 to F5, and F6 if the appetite allows.
- The checker in the maintainer's scratchpad is no longer used. It stays outside the repository, as it always was.
- Reference-style links are not checked.
