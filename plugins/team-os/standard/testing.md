# Testing

Level: core · Prefix: TO · Owner: the team-os maintainer
Scope: what tests and guards must prove, how they are trusted, what they run against, and how their results are read.

The key words MUST, MUST NOT, SHOULD, SHOULD NOT and MAY in this document are to be interpreted as described in BCP 14 (RFC 2119, RFC 8174) when, and only when, they appear in all capitals.

Where tests run, locally or only in a shared gate, is each company's or project's verification policy, declared under DCL. Writing the test before the code is part of the methods in `build-system` and `resolve-issue` ([ADR 0003](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0003-combine-spec-driven-and-test-driven-development.md)).

### TO-TST-1 · A fix enters with the test that reproduces the bug

- **Rule:** A bug fix MUST include a test that reproduces the bug: it fails without the fix and passes with it.
- **Why:** Without that test, the bug comes back. The first adopting company's project standard requires it for every fixed bug (2026-10-27), and the second adopting team requires it for every fix.
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** to build: the validator flags a fix pull request that touches no test
- **Applies to:** every bug fix
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-TST-2 · A test or guard is seen to fail before it is trusted

- **Rule:** Before a new test or guard is trusted, the code it protects MUST be broken on purpose, with a mutation. The test or guard MUST be seen to fail, and the code restored.
- **Why:**
  - A test that passes with the defect in place protects nothing. The first adopting company's project standard requires seeing every guard fail with a mutation (2026-10-27). The second adopting team checks every fix the same way.
  - Google describes mutation analysis as "one of the strongest test-adequacy criteria", and runs it on the code changed in each review ("Practical Mutation Testing at Scale", arXiv 2102.11378, 2021, consulted 2026-12-21).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every new test and guard
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-TST-3 · A guard scans, and fails when its scan is empty

- **Rule:** A guard MUST discover what it checks by scanning the code or the data, not from a list written by hand. It MUST fail when its scan finds nothing to check. Its list of exceptions MUST give a reason for each entry.
- **Why:**
  - In the first adopting company, a guard built from a hand-written list did not see 11 markers emitted without a constant (project standard, 2026-10-27).
  - ArchUnit fails a rule by default when its scan matches nothing, because a renamed package would otherwise pass unchecked (archunit.org user guide, consulted 2026-12-21).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every guard
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-TST-4 · What lives in the database is tested against a real one

- **Rule:** Database behavior, such as constraints, triggers, partial indexes and migrations, MUST be tested against a real database of the same engine, built by the project's migration chain. A test MUST NOT build the schema by hand.
- **Why:**
  - In the first adopting company, three production incidents in one month passed with green tests. One of them rejected 135,000 links, and another took a sync down for two days (project standard, 2026-10-27).
  - *Software Engineering at Google*, chapter 13: "Prefer Realism Over Isolation" (abseil.io, consulted 2026-12-21).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every test of database behavior
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-TST-5 · Characterize before refactoring untested code

- **Rule:** Before refactoring code that has no tests, its current behavior SHOULD be pinned down with characterization tests, and they SHOULD be green.
- **Why:**
  - In the first adopting company, one phase did this and changed a core component with no regressions (project standard, 2026-10-27).
  - The term "characterization test" was coined by Michael Feathers, for protecting the existing behavior of legacy code (Wikipedia, secondary, consulted 2026-12-21).
- **Strength:** SHOULD · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every refactoring of untested code
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-TST-6 · Every acceptance criterion has a test or evidence

- **Rule:** Every acceptance criterion MUST have either a test that names its id, or recorded evidence.
- **Why:** This is the link between specification and tests that [ADR 0016](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0016-build-systems-with-sized-ceremony-and-a-living-spec.md) sets. Without it, a criterion can be met on paper only.
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** to build: the validator fails when a criterion has neither a test nor evidence
- **Applies to:** every acceptance criterion
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-TST-7 · Tests are deterministic

- **Rule:** A test MUST inject or fix the clock, randomness and the network. A test that is flaky, passing and failing with the same code, MUST be quarantined with an owner and a date, and MUST NOT be retried until it passes.
- **Why:**
  - Google measured about 1.5% of all test runs as flaky, and almost 16% of its tests with some flakiness. Among the causes is relying on non-deterministic behavior ("Flaky Tests at Google and How We Mitigate Them", Google Testing Blog, 2016-05, consulted 2026-12-21).
  - In the first adopting company, a recent fix had to inject the clock into a cache test.
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every test
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-TST-8 · A check's exit status is never masked

- **Rule:** The exit status of a test, lint or validation MUST NOT be masked by what follows it: no pipe into `tail`, `head` or `grep`, no `|| true`, no `; echo`. The exception is a pipe run with `pipefail` set.
- **Why:**
  - bash's own help for `set`: with `pipefail`, a pipeline returns the status of the last command that failed. Without it, a pipeline returns the status of its last command. `(exit 3) | tail -1` returns 0 (checked 2026-12-21, bash 5.2).
  - The second adopting team lists this trap in its session methodology.
  - This repository's own sessions ran its validators piped into `tail` until 2026-12-21.
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** to build: a Claude Code hook that warns when a check command is piped without `pipefail`
- **Applies to:** every check run by a session, a script or CI
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-TST-9 · New pure logic has unit tests

- **Rule:** New pure logic, meaning functions without side effects such as formatting, parsing, rules and calculations, SHOULD have unit tests.
- **Why:** In the first adopting company's frontend, only 3 of 50 controllers had a test (project standard, 2026-10-27).
- **Strength:** SHOULD · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** new pure logic
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-TST-10 · A test or guard gives the same verdict on every machine

- **Rule:** A test or guard MUST give the same verdict on every machine for the same content and the same declared inputs, such as a base commit or a date. It MUST NOT let the configuration of the person who runs it decide that verdict: user, system or per-clone tool settings (for git: global and per-clone excludes, the default branch, signing, line endings), environment variables it does not declare, the locale or the local time zone. When a tool it calls reads such settings, it MUST neutralize them explicitly.
- **Why:**
  - On 2026-12-21, a seeded test showed that this repository's validator passed its check that `.gitignore` covers personal files (REP-07) on the maintainer's laptop for the wrong reason: the maintainer's global git excludes held the line the repository lacked. The check would have failed in CI and on every other machine.
  - This repository's validator tests neutralize five personal git settings (name, email, signing, line endings and the default branch) and six environment variables that pre-commit and GitHub Actions set (`tests/validator/helpers.mjs`, measured 2026-12-21).
  - git's documentation separates the patterns every developer needs, in `.gitignore`, from those "specific to one user's workflow", in `info/exclude`, and those one person wants ignored everywhere, in `core.excludesFile` (git-scm.com/docs/gitignore, consulted 2026-12-21). A check of what the repository shares reads only the first.
  - Bazel: "When given the same input source code and product configuration, a hermetic build system always returns the same output by isolating the build from changes to the host system" (bazel.build/basics/hermeticity, consulted 2026-12-21).
  - TO-TST-7 covers what changes between runs. This rule covers what changes between machines.
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every test and guard
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (lesson of the validator initiative, approved by the maintainer).
