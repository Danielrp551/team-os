# F1 · standard · Done

## Where it runs

- **Branch `validator-f1`:** CI on Linux (Node 22 and 24) and Windows (Node 22). The run is recorded below once it finishes.
- **On `main`:** after the maintainer approves the merge (human checkpoint 3).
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
