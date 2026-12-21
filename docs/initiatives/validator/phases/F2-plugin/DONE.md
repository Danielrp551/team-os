# F2 · plugin · Done

## Where it runs

- **Branch `validator-f2`, since 2026-12-21:** CI green on Linux (Node 22 and 24) and Windows (Node 22), [run 50839756955](https://github.com/Danielrp551/team-os/actions/runs/50839756955).
  - 88 tests on each runner; 8.3 seconds on Linux with Node 24.
  - The validator on this repository: 42 ms (Linux, Node 22), 53 ms (Linux, Node 24) and 160 ms (Windows). A `workflow_dispatch` run has no base, so it said PLG-01 was skipped, as designed. The push to `main` will compare with the commit before it.
- **On `main`, since 2026-12-21:** merged as a fast-forward to `c6a2644` with the maintainer's approval («okey apruebo, procede»). The push ran the validator against the commit before it, `31d7b9f`, and PLG-01 confirmed the version went from 0.0.22 to 0.0.23 ([run 50841231549](https://github.com/Danielrp551/team-os/actions/runs/50841231549)).
- **Roll back:** revert the merge. The validator goes back to F1, and the plugin to 0.0.22.

## What changed in behavior

- **The validator compares with a base,** always from a merge base:
  - `--base <ref>`;
  - in pre-commit, what is staged against what was pushed, or against `HEAD` when the branch has no upstream;
  - in GitHub Actions, the base of the event. A base missing from the clone exits 2 and asks for `fetch-depth: 0`;
  - with no base, the checks that need one are skipped, and the run says so.
- **PLG-01:** a change under a plugin needs a higher semantic version.
- **PLG-02 to PLG-08:** each skill's frontmatter is checked:
  - its name;
  - its allowed fields;
  - the 1,024 and 1,536 character limits;
  - a body under 500 lines;
  - a YAML subset that every tool reads the same way.
- **PLG-00:** a marketplace with no local plugin, or a local source that does not exist.
- **The spec's AE4 example changed:** a plugin with no skills is legitimate, because role bundles hold only dependencies.

## What remains

- `metadata.pluginRoot` in a marketplace is not read.
- `compatibility` and `metadata` have no limits checked.
- The test suite takes about 75 seconds on Windows, most of it in git calls. It ran 4.8 seconds on Linux in F1. If it becomes a burden, the seeded cases move in process.
