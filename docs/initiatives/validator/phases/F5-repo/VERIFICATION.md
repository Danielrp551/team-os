# F5 · repo · Verification

Written before implementing, so the bar cannot move once results are in. The evidence column is filled afterwards.

## Rules for the reads

- Everything runs on fixtures in temporary git repositories, built from the invented "Acme shop" in `tests/validator/fixtures/repo/`.
- The level-3 pre-commit test uses a throwaway local repository in the scratchpad, pointed at a local clone of this repository. It touches no company repository.

## Preconditions

- F4 is on `main`, and its 127 tests pass.
- The tests are written first and seen to fail before the checks exist.

## By acceptance criterion

| Criterion | How it is checked | Environment | Expected | Evidence | Level |
|---|---|---|---|---|---|
| AE23 | The block cases | local, CI | a missing end, a missing required line, a placeholder and an empty value are reported by their rule; conditional lines follow code detection; a second block and a fenced block fail; text around the block, `${{ }}` and `project none` pass | the REP-01 and REP-02 cases pass: missing end, missing lines by rule, second and fenced blocks, placeholder, empty value; `${{ }}`, `project none` and a repository without code pass | 2 |
| AE24 | The `CLAUDE.md` cases | local, CI | a first line other than the import fails; none at all, own lines below, a BOM or trailing spaces pass | a first line other than the import fails; none, a BOM and trailing spaces pass | 2 |
| AE25 | The settings and `adoption.json` cases | local, CI | no settings, no `language`, a missing deny rule, an unreadable file, no `adoption.json` and an empty `company.deny` fail; extra rules and `Read(.env)` forms pass | missing, unreadable and language-less settings, a missing deny rule, no adoption.json and an empty deny list fail; `Read(.env)` and extra rules pass | 2 |
| AE26 | The `REVIEW.md` and `.gitignore` cases | local, CI | no `REVIEW.md` and each unignored file fail; `*.local.md` and anchored patterns pass | no REVIEW.md and each unignored file fail; `*.local.md` and anchored patterns pass. The test found the maintainer's global excludes hiding a missing line, now excluded | 2 |
| AE27 | The managed-file cases | local, CI | an edited managed file warns and passes; CRLF is no drift | an edited managed file is a warning with exit 0; CRLF is no drift | 2 |
| AE28 | The marker cases | local, CI | each EXC mistake fails; a core marker with reason and decision passes, without decision fails; markdown, binary and untracked files are not read; a company-prefix id passes | each EXC mistake fails; core and company markers are checked on their own; markdown, binary and ignored files are not read | 2 |
| AE29 | The debt cases | local, CI | growth against the base, an expired or malformed `until`, a wrong count and an unknown id fail; `never` passes; no base skips DEBT-01 | growth against the base, expired and malformed until, a wrong count and an unknown id fail; never passes; without a base DEBT-01 is named as skipped | 2 |
| AE30 | pre-commit on a throwaway repository, using the hook from a local clone of this repository at a commit | local | the hook installs Node 24.16.0 and runs the validator; a seeded mistake fails the commit | a throwaway copy of the fixture, with the hook pinned to `060940c`: pre-commit installed Node 24.16.0 and passed in 1 minute 20 seconds; a marker without a reason then failed the hook with EXC-01, in 5.5 seconds | 3 |
| AE30 | The reusable workflow job in this repository's CI | CI | green; `.team-os-core` never appears in the output | green in [run 50855339218](https://github.com/Danielrp551/team-os/actions/runs/50855339218); it validated this repository with 158 link files, the same count as a local run, so `.team-os-core` was never read | 3 |
| Portability | CRLF in every text file of the fixture | local, CI | the same findings as LF | the CRLF test passes, and CI is green on Windows | 2 |
| Each check matters | Each seeded case without its check | local, CI | the id is no longer reported | every seeded case loses its finding without its check | 2 |

## Result

Passed. 19 of 23 repository tests failed before the checks existed, then all passed. 150 tests in CI, [run 50855339218](https://github.com/Danielrp551/team-os/actions/runs/50855339218), green on Linux (Node 22 and 24) and Windows, with the reusable workflow job green too.
