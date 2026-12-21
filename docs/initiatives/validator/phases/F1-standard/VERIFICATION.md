# F1 · standard · Verification

Written before implementing, so the bar cannot move once results are in. The evidence column is filled afterwards.

## Rules for the reads

- Everything runs on this repository and on fixtures in temporary folders.
- Nothing touches a company repository or any network service other than GitHub Actions for this repository.

## Preconditions

- The clean fixture passes before any seeded test runs.
- `plugins/team-os/standard/index.json` is generated from the current rule blocks.

## By acceptance criterion

| Criterion | How it is checked | Environment | Expected | Evidence | Level |
|---|---|---|---|---|---|
| AE1 | `node plugins/team-os/scripts/validate.mjs` on this repository, and the clean-fixture test | local, CI on Linux and Windows | exit 0; the scopes; "87 rules, 0 errors"; the elapsed time | exit 0 on this repository: 87 rules, 134 link files, 0 errors, 424 ms locally. The clean-fixture test passes | 3 |
| AE2 | The seeded-problem test | local, CI | `file:line: error <id> …`, exit 1 | the AE2 test asserts the exact line | 2 |
| AE3 | The annotation test with `GITHUB_ACTIONS=true` and a summary file | local, CI | 10 annotations of each severity, 24 entries in the summary | 10 error and 10 warning commands, escaped; 24 summary entries; the end-to-end run writes both | 2 |
| AE4 | The empty-standard test | local, CI | STD-00, exit 1 | STD-00 reported, exit 1 | 2 |
| AE5 | The broken-run tests | local, CI | exit 2 with the reason | five broken runs exit 2 with their reason | 2 |
| AE6 | The prefix-collision test in `warn` and in `block` | local, CI | a warning with exit 0; an error with exit 1 | a warning with exit 0 in warn; an error with exit 1 in block | 2 |
| AE7 to AE10, AE13 | One seeded test per check | local, CI | each check id, exit 1 | 32 seeded cases, each with its exact set of findings | 2 |
| AE7 to AE10, AE13 | The in-process test that runs each seeded case without its check | local, CI | the id is no longer reported | every seeded case loses its finding without its check | 2 |
| AE11 | The queue test, and the run on this repository | local, CI | two groups of ids; exit 0 | two queue lines; on this repository 32 MUST rules by review and 38 by to build | 2 |
| AE12 | The index tests | local, CI | a sorted `index.json`; STD-13 on a stale one | the index is sorted by number (WRK-9 before WRK-10); stale and missing indexes fail | 2 |
| Speed | The real-repository test asserts the time the validator reports | CI on Linux | under 10 seconds | 424 ms locally; 38 ms and 54 ms on Linux, 86 ms on Windows, in CI | 3 |
| The old checker retired | `.github/workflows/validate.yml` and `.pre-commit-config.yaml` run the validator, and the commit routine uses it instead of the scratchpad script | local, CI | the validator in both | both run the validator; the scratchpad checker is no longer used | 2 |
| Portability | The same suite on both CI runners, and the CRLF test | CI | green on both | green on Linux with Node 22 and 24, and on Windows with Node 22; the CRLF test passes | 3 |
| Purity, dependencies, network, determinism, side effects | Their tests | local, CI | green | the scanners catch every planted violation, then pass on the real source; two runs match; no file changes | 2 |

## Real state after merging

- **What is serving:** the commit on `main`, with the CI run that shows the `validator` job green on both runners.
- **Measurement against the success criterion:**
  - criterion 1: 0 problems on the tree;
  - criterion 2: every seeded mistake caught, as a count;
  - criterion 3: the elapsed time.

## Result

Passed. Locally on Windows with Node 24: 51 tests in 33 seconds. In CI, [run 50834846792](https://github.com/Danielrp551/team-os/actions/runs/50834846792), green on all three runners. The success criterion for F1: 0 problems on the tree, 32 of 32 seeded mistakes caught, and 38 to 86 ms per run.
