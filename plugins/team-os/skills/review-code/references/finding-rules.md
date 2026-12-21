# What counts as a finding

Telling the reviewer what *not* to report is what keeps a review precise. Every source agrees on this.

## A finding has all of these

- **The location:** the file and the line, with the literal line quoted.
- **The scenario:** a concrete input or situation, and the wrong result it produces.
- **What it violates**, if anything: the acceptance criterion (`AE3`), or the rule of the standard by its id.
- **For a blocking finding, a demonstration:** a test that fails, or the scenario traced through the code step by step. A blocker without a demonstration is a doubt, not a finding.

## Severity

| Severity | Meaning |
|---|---|
| **Blocks** | It breaks behavior, leaks data, blocks a rollback, or violates a blocking rule of the standard. Fix it before merging |
| **Should fix** | A real problem with a limited impact. Fix it in this change, or record why not |
| **Note** | Worth knowing, with no action required now |

Pre-existing bugs (already in the code and left as they were) and nits go in their own sections, never mixed with the findings. Report **at most five nits**.

## Do not report

- Style, formatting, naming preferences: the linter and the style guide own them.
- Anything CI already enforces: lint, types, formatting, tests that run in CI.
- Generated files, lockfiles, vendored code.
- Speculation: "this might be slow", "this could break if…", without a scenario that shows it.
- Theoretical risks with no path to them in this change.
- Refactoring wishes, and rewrites of code the change did not touch.
- Behavior the spec does not mention, unless a reasonable user would clearly expect otherwise. In that case, mark it as a doubt.

## Conformance lens: what to check

- **Each acceptance criterion** of the intent gets one verdict: `met`, `missing`, `misunderstood`, or `not verifiable from the diff`.
- **Behavior nobody asked for** is listed as `extra`. It is often scope creep, and sometimes a bug.
- **Each applicable rule of the standard** at all three levels. Cite its id, and say whether the change violates it or adds to its frozen debt.
- **Tests:** every criterion has at least one test that names it, and the tests check behavior, not implementation details.
- **Evidence:** what the pull request record claims (red-green, the verification, the real state after deploying) is backed by a command and its output, a query and its result, or a screenshot.

## Risk lenses: what to check

- **Data and migrations:**
  - migrations are additive (expand first, contract later);
  - constraints live in the database;
  - every reader of changed data is accounted for;
  - large backfills run in batches outside the migration;
  - no lock waits on hot tables.
- **Contracts and concurrency:**
  - each contract has a single owner and a version;
  - writes are idempotent where retries happen;
  - no transaction stays open across a network call;
  - ordering and duplicate delivery are handled.
- **Security** goes to the built-in `/security-review`. On top of it, check that no personal data or credentials appear in logs, errors or evidence.
