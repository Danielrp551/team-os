# Code

Level: core · Prefix: TO · Owner: the team-os maintainer
Scope: how code is written, in any language: names and language, market data, configuration, errors, shared utilities, escape hatches, size, and the lint and type gate.

The key words MUST, MUST NOT, SHOULD, SHOULD NOT and MAY in this document are to be interpreted as described in BCP 14 (RFC 2119, RFC 8174) when, and only when, they appear in all capitals.

Layering, transactions and data contracts are in the architecture area. Which skills, plugins and code patterns a company uses are the company's own, declared in its instance.

### TO-COD-1 · Code is written in English

- **Rule:** New or touched identifiers and code comments MUST be in English. Text a person reads, such as interface copy, messages and prompts, MUST be in the language the company declares. Existing identifiers in another language are frozen, and renamed only when their domain is rebuilt.
- **Why:**
  - Both adopting teams already write code in English. The first company's project standard requires it for every new or touched identifier and comment (2026-10-27).
  - Agents read code far more often than people do, which is the reasoning of [ADR 0009](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0009-write-agent-facing-content-in-english.md).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** new or touched code
- **Debt:** none at the core level. Each project freezes its own
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-COD-2 · A name describes the concept

- **Rule:** A name SHOULD describe the concept it holds. It SHOULD NOT carry its data source, a country, or a project phase.
- **Why:** In the first adopting company (project standard, 2026-10-27):
  - a column named after one country did not serve the next one;
  - a column named after its source forced a change of shape when a second source arrived;
  - phase codes in names expire, and 267 test files and 36 markers still carried them.
- **Strength:** SHOULD · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** new or touched names
- **Debt:** none at the core level
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-COD-3 · No market data written in the code

- **Rule:** Code MUST NOT hold market or tenant data as literals: country, currency and its symbol, time zone, language, phone prefix, document format or brand. It MUST read them from data, without a default value.
- **Why:** When the first adopting company opened a second country (project standard, 2026-10-27):
  - the code held a fixed currency symbol, fixed time zones and a fixed 11-digit tax id;
  - an agent in the new locale could not be published, because the only registered language was the first country's.

  This is principle 3 of the [standard](README.md#principles).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** to build: a forbidden-literal check, fed by the list of literals the company declares
- **Applies to:** all code
- **Debt:** none at the core level. Each project freezes its own
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-COD-4 · Configuration enters through one door

- **Rule:** Environment variables and other runtime configuration MUST be read only in the configuration module the project declares. The rest of the code receives configuration from it.
- **Why:**
  - The Twelve-Factor App requires "strict separation of config from code" (12factor.net/config, consulted 2026-12-21).
  - In the first adopting company, a misspelled variable was ignored silently (project standard, 2026-10-27).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** to build: a check that finds environment reads outside the declared module
- **Applies to:** all code
- **Debt:** none at the core level
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-COD-5 · No error is swallowed silently

- **Rule:** A broad catch, such as `except Exception` or an empty `catch`, MUST log the error with its trace, or re-raise it.
- **Why:**
  - In the first adopting company, 57 of 360 broad catches were silent (project standard, 2026-10-27).
  - Ruff's documentation says that the try-except-pass pattern "may hide errors that could otherwise reveal unexpected behavior" (rule S110, docs.astral.sh, consulted 2026-12-21).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** guard: Ruff `BLE001` and `S110` in Python, and ESLint `no-empty` in JavaScript and TypeScript, each with a frozen baseline
- **Applies to:** all code
- **Debt:** none at the core level
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-COD-6 · One utility per concept

- **Rule:** New code MUST use the existing utility for a concept, such as the phone normalizer, the clock or the batcher, instead of writing another one.
- **Why:** In the first adopting company, one backend had at least (project standard, 2026-10-27):
  - 10 phone normalizers;
  - 9 batch-size constants and 3 chunkers;
  - 93 local ways of reading the current time;
  - 7 clients for the same task queue.

  This is principle 2 of the [standard](README.md#principles).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** new code
- **Debt:** none at the core level
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-COD-7 · Every escape hatch says what it skips and why

- **Rule:** A lint suppression, a type-checker ignore, an `Any` or an `any` MUST name what it skips and say why, in the same line or the line above.
- **Why:**
  - In the first adopting company there were 931 untyped `Any` and 36 suppressions without a reason (project standard, 2026-10-27).
  - Google's Python style guide asks for an explanation on every suppression, so suppressions can be searched (google.github.io/styleguide/pyguide.html, consulted 2026-12-21).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** guard:
  - Ruff `PGH004` and `ANN401`;
  - `@eslint-community/eslint-comments/require-description`;
  - `@typescript-eslint/no-explicit-any`;

  each with a frozen baseline.
- **Applies to:** all code
- **Debt:** none at the core level
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-COD-8 · New files and functions stay under the declared size

- **Rule:** A new file and a new function SHOULD stay under the size limits the project declares. The suggested defaults are 1,000 lines per file and 150 per function. Existing ones SHOULD be frozen at their current size.
- **Why:** In the first adopting company's backend, 40 files exceeded 1,000 lines, one of them 3,753, and 232 functions exceeded 100 lines (project standard, 2026-10-27). The cost for agents, which read large files into their context, is an interpretation, not a measurement.
- **Strength:** SHOULD · **State:** warn (since 2026-12-21)
- **Enforced by:** to build: a size check with a ratchet
- **Applies to:** new files and functions
- **Debt:** none at the core level
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-COD-9 · Lint and type checks gate the whole codebase

- **Rule:** The linter and the type checker MUST run over the whole codebase as a gate, with their existing violations frozen in a baseline.
- **Why:** In the first adopting company, the frontend lint covered 15 paths, and nothing gated a merge on it (project standard, 2026-10-27). The baseline is the ratchet of [ADR 0021](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0021-write-each-rule-as-a-block-with-strength-state-and-a-ratchet.md).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** to build: the CI template
- **Applies to:** every repository with code
- **Debt:** none at the core level
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).
