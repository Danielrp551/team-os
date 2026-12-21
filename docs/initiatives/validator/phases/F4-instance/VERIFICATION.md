# F4 · instance · Verification

This file was written after the implementation, by mistake. The bar was fixed before any code by the tests, which were written first and seen to fail (14 of 14), and by the plan's test table.

## Rules for the reads

Everything runs on fixtures in temporary git repositories, built from the invented Acme instance in `tests/validator/fixtures/instance/`.

## Preconditions

- F3 is on `main`, and its 113 tests pass.

## By acceptance criterion

| Criterion | How it is checked | Environment | Expected | Evidence | Level |
|---|---|---|---|---|---|
| AE20 | The declarations, INS-01 and INS-02 cases | local, CI | a declarations file is not an area; the template as is gives only INS-02; missing sections warn by their rule; placeholders, empty and deleted fields, repeated and unknown sections are reported; code, fences and comments are not placeholders | 14 of 14 tests failed before the checks existed, then passed | 2 |
| AE21 | The INS-03 and INS-04 cases | local, CI | `core.lock` and the marketplace must agree on a full sha, repository and path; a ranged dependency on the core fails; equivalent forms pass | as above | 2 |
| AE22 | The INS-05 cases | local, CI | a missing, placeholder, outside or folder runbook is reported; `none` and link or backtick forms pass | as above | 2 |
| AE4 | INS-00 | local, CI | an instance without declarations fails, and nothing else runs on them | as above | 2 |
| AE6 | The per-finding severity case | local, CI | a declaration whose rule is in `block` is an error, another stays a warning, and JSON carries each rule | as above | 2 |
| The fixture | The validator on the Acme instance | local | 8 of 8 declarations, 0 errors | `instance: 8 of 8 declarations, 0 errors, 0 warnings` | 2 |

## Result

Passed locally on Windows with Node 24: 14 instance tests. In CI, [run 50848779592](https://github.com/Danielrp551/team-os/actions/runs/50848779592), 127 tests green on all three runners.
