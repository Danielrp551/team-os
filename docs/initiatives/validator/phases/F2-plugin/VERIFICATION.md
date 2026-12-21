# F2 · plugin · Verification

Written before implementing, so the bar cannot move once results are in. The evidence column is filled afterwards.

## Rules for the reads

Everything runs on this repository and on fixtures in temporary git repositories. Nothing touches another repository.

## Preconditions

- F1 is on `main`, and its 51 tests pass.
- The fixture gains two clean skills, and the clean fixture passes.

## By acceptance criterion

| Criterion | How it is checked | Environment | Expected | Evidence | Level |
|---|---|---|---|---|---|
| AE14 | The PLG-01 tests with `--base`, with `PRE_COMMIT=1`, and with GitHub event files | local, CI | a missing, a lower or a malformed version fails; a bump, a change outside the plugin, and a new plugin pass | no bump, a lower version and a pre-release of the same version fail; a bump and a bump with build metadata pass; deleted, untracked and manifest-only changes count; outside changes do not; only the changed plugin of two fires; a new plugin is not compared; `--base main` from a branch behind `main` passes | 2 |
| AE14 | A commit on this repository that changes a skill without a bump | local | pre-commit fails with PLG-01; with the bump it passes | with 0.0.22 staged, `pre-commit run team-os-validator` failed with PLG-01 ("changed since HEAD (4 files …) but its version 0.0.22 is not higher"); with 0.0.23 it passed | 3 |
| AE14 | The push to `main` | CI | the run names its base, the push's `before`, and passes | the push compared with `31d7b9f` ("push, the commit before it") on all three runners, and passed: 0.0.22 to 0.0.23 ([run 50841231549](https://github.com/Danielrp551/team-os/actions/runs/50841231549)) | 3 |
| AE14 | The CI events and pre-commit cases of the plan's test table | local, CI | each base as the event table says; a base not in the clone exits 2 | a pull request base, a push `before`, zeros and an unknown `before` falling back to `origin/main`, a tag push and `workflow_dispatch` skipping by name, a missing base sha and a broken event file exiting 2; pre-commit against what was pushed, staged-only, first commit, and pre-commit winning over GitHub | 2 |
| AE15 | One seeded case per PLG check, PLG-02 to PLG-08 | local, CI | each check id, exit 1, and gone without its check | one case per check with its exact findings, each gone without its check; boundaries at 1,024/1,025, 1,536/1,537, 500/501 lines, 64/65 characters, and code points outside the BMP; overlaps | 2 |
| AE4 | The PLG-00 case | local, CI | PLG-00, exit 1 | a remote-only marketplace, and a dangling local source next to a good one | 2 |
| AE5 | `--base` that cannot be resolved | local, CI | exit 2 with the reason | `--base no-such-ref` exits 2 with "git cannot resolve it" | 2 |
| No base | A run with no base | local | exit 0, and a line saying PLG-01 was skipped | exit 0; "base: none (no base: …); PLG-01 skipped" | 2 |
| The real repository | The validator on this repository | local, CI | 8 skills, 0 errors | 8 skills, 0 errors, against `HEAD`, in 477 ms locally | 3 |

## Result

Passed. Locally on Windows with Node 24: 88 tests. In CI, [run 50839756955](https://github.com/Danielrp551/team-os/actions/runs/50839756955), green on all three runners. The push to `main` is checked after the merge.
