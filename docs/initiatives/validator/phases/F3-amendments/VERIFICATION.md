# F3 · amendments · Verification

Written before implementing, so the bar cannot move once results are in. The evidence column is filled afterwards.

## Rules for the reads

Everything runs on this repository and on fixtures in temporary git repositories.

## Preconditions

- F2 is on `main`, and its 88 tests pass.

## By acceptance criterion

| Criterion | How it is checked | Environment | Expected | Evidence | Level |
|---|---|---|---|---|---|
| AE16 | The AMD-01 cases | local, CI | a change without a new entry fails; with one it passes; whitespace and moves are no change | a change without an entry fails; Edited and Tightened record it; trailing whitespace, CRLF and moves are no change; a reordered field and a moved-and-edited rule fail; exceptions and lower debt need no entry; dates after today, before the base or impossible do not count; counted per rule; an edited tombstone fails | 2 |
| AE16 | A rule of this repository edited without a History entry, staged | local | pre-commit fails with AMD-01; with an `Edited` entry it passes. The edit is then undone | TO-GIT-1 edited and staged: `pre-commit run team-os-validator` failed with AMD-01 ("TO-GIT-1 changed since HEAD, but its History has no new dated entry"); with "Edited 2026-12-21 (editorial)" it passed. The file was restored identical to HEAD | 3 |
| AE17 | The AMD-02 cases | local, CI | a removal without a tombstone fails | a removed rule, a removed tombstone, a removed area file (at the folder) and a renamed rule fail; a tombstone in its place passes | 2 |
| AE18 | The AMD-03 case | local, CI | a revived tombstone fails | a revived tombstone fails at its heading | 2 |
| AE19 | The AMD-04 cases | local, CI | owner entries without an approver fail | each of Amended, Promoted, Re-frozen and Redacted fails without an approver and with `<who>`, and passes with one; new tombstones from a rule or from nothing fail without one | 2 |
| AE33 | The AMD-05 cases | local, CI | a new rule without `Added` fails | a new rule with "Introduced" fails; with "Added" it passes | 2 |
| AE34 | The AMD-06 and AMD-07 cases | local, CI | each class change without its entry fails; rewriting History fails | warn to block, MUST to SHOULD, block to warn and a debt that grows fail without their entry; a rewritten entry fails; an approved Redacted entry passes | 2 |
| No base | A run with no base | local | the seven checks named as skipped | the base line names AMD-01 to AMD-07 as skipped | 2 |
| The CI path | The F2 tests of GitHub events, now with an AMD case | local, CI | a pull request base fires AMD-01 | a pull_request event with the base's sha fires AMD-01 | 2 |

## Result

Passed locally on Windows with Node 24: 25 amendment tests, each seen to fail without its check. In CI, [run 50844576076](https://github.com/Danielrp551/team-os/actions/runs/50844576076), 113 tests green on all three runners.
