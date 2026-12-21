# F5 · repo · Plan

## Scope

- **In:**
  - the checks REP-01 to REP-09, EXC-01 to EXC-05 and DEBT-01 to DEBT-03 on an adopted repository;
  - the project standard that the team-os block declares;
  - how a company repository runs the validator: the root `package.json` and `.pre-commit-hooks.yaml`, and the reusable workflow.

  It covers AE23 to AE30.
- **Out:**
  - running the project's linters, tests or other guards (spec, out of scope);
  - checking that a declared value is right;
  - whether a project's own lines in `CLAUDE.md`, below the import, belong there.
- **Also fixes:**
  - **`adoption.json` gains `company.prefix` and `company.deny`** (D-5), and says how its hashes are taken. `adopt-repo/references/repo-files.md` is updated.
  - **`CLAUDE.md` leaves the managed hashes.** The project may add its own lines below the import, so a hash of the whole file would always drift. REP-03 checks the import line instead.
  - **The new check REP-09** (`adoption.json` itself), added to the spec as part of AE25.
  - **The exceptions and debt of core and company rules.** A project cannot edit those rules' **Exceptions** and **Debt** fields. So the cross-checks against the rule apply to the project's own rules only, and the record of a core or company rule's exception is its marker, with its `decision=`.
- **Visible result:**
  - a clean invented repository, "Acme shop", passes;
  - each seeded mistake is reported under its id;
  - the same validator runs on this repository through the reusable workflow.
- **Method:** tests first, and VERIFICATION.md before any code.

## Assumptions checked

| Assumption | How it was checked | Holds |
|---|---|---|
| An adopted repository carries the block between `<!-- team-os:begin -->` and `<!-- team-os:end -->` in `AGENTS.md` | `templates/repo/agents-block.md` | yes |
| The block's lines and their rules | The template: Standard (TO-DCL-1), Git identity (TO-DCL-3), Verification policy (TO-DCL-5), Configuration module (TO-DCL-7) and Review (TO-DCL-10) always; five optional lines | yes |
| TO-DCL-5 and TO-DCL-7 apply to repositories with code only | Their **Applies to** in `standard/declarations.md` | yes. "Code" is defined below |
| The files adoption writes | `adopt-repo/references/repo-files.md` | yes |
| TO-SEC-2 names the deny rules; TO-SEC-1 covers personal configuration files | `standard/security.md` | yes |
| The exception marker and the debt file | `standard/rule-format.md`, "Debt" and "Exceptions" | yes |
| pre-commit `language: node` needs a root `package.json` with a `bin` | [research §1](../../research.md#1-pre-commit-with-language-node) | yes |
| A reusable workflow checks out its own code at `job.workflow_sha` | [research §2](../../research.md#2-github-actions-in-an-adopting-repository) | yes |

## Design for this phase

### The repository scope

- **Detected by the team-os block in the root `AGENTS.md`.** The first line names `repository (.)`. Monorepos with blocks in subfolders are out of this phase: only the root is read.
- **Core rules, their states and ids** come from the `index.json` shipped next to the validator, found from its own path. In a company repository it runs from the commit `core.lock` pins, so that index is the pinned core's.
- **Tests build each repository in a temporary git repository** from `tests/validator/fixtures/repo/`, as the other phases do. A fixture's `CLAUDE.md` is stored as `CLAUDE.fixture.md`, so no session loads it as instructions.
- **One summary line:** `repository: <level from adoption.json>, <n> errors, <n> warnings`.
- **The project standard** is the path in backticks after `project` on the block's Standard line. When the line says `project none`, or the folder does not exist, there is none. Otherwise it joins the standard checks (STD and AMD) at level `project`.
- **A repository has code** when git tracks, outside `node_modules/`, `vendor/` and `third_party/`, a file with a source extension: `.py`, `.js`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.jsx`, `.vue`, `.svelte`, `.go`, `.java`, `.kt`, `.rb`, `.php`, `.cs`, `.rs`, `.swift`, `.scala`, `.dart`, `.ex`, `.exs`, `.c`, `.cc`, `.cpp`, `.h`, `.hpp`, `.tf`, `.sql`, `.sh`.

### The block

- **The block** starts at the first `<!-- team-os:begin -->` outside fenced code and ends at the next `<!-- team-os:end -->`. A second begin marker is REP-01.
- **A line** is `- **Label:** value`, as in the template. Indented lines below it continue the value. The trailing `(TO-DCL-n)` tag is not part of the value.
- **A placeholder** is `{{…}}` outside inline code, fences and comments, and not preceded by `# F5 · repo · Plan

## Scope

- **In:**
  - the checks REP-01 to REP-09, EXC-01 to EXC-05 and DEBT-01 to DEBT-03 on an adopted repository;
  - the project standard that the team-os block declares;
  - how a company repository runs the validator: the root `package.json` and `.pre-commit-hooks.yaml`, and the reusable workflow.

  It covers AE23 to AE30.
- **Out:**
  - running the project's linters, tests or other guards (spec, out of scope);
  - checking that a declared value is right;
  - whether a project's own lines in `CLAUDE.md`, below the import, belong there.
- **Also fixes:**
  - **`adoption.json` gains `company.prefix` and `company.deny`** (D-5), and says how its hashes are taken. `adopt-repo/references/repo-files.md` is updated.
  - **`CLAUDE.md` leaves the managed hashes.** The project may add its own lines below the import, so a hash of the whole file would always drift. REP-03 checks the import line instead.
  - **The new check REP-09** (`adoption.json` itself), added to the spec as part of AE25.
  - **The exceptions and debt of core and company rules.** A project cannot edit those rules' **Exceptions** and **Debt** fields. So the cross-checks against the rule apply to the project's own rules only, and the record of a core or company rule's exception is its marker, with its `decision=`.
- **Visible result:**
  - a clean invented repository, "Acme shop", passes;
  - each seeded mistake is reported under its id;
  - the same validator runs on this repository through the reusable workflow.
- **Method:** tests first, and VERIFICATION.md before any code.

## Assumptions checked

| Assumption | How it was checked | Holds |
|---|---|---|
| An adopted repository carries the block between `<!-- team-os:begin -->` and `<!-- team-os:end -->` in `AGENTS.md` | `templates/repo/agents-block.md` | yes |
| The block's lines and their rules | The template: Standard (TO-DCL-1), Git identity (TO-DCL-3), Verification policy (TO-DCL-5), Configuration module (TO-DCL-7) and Review (TO-DCL-10) always; five optional lines | yes |
| TO-DCL-5 and TO-DCL-7 apply to repositories with code only | Their **Applies to** in `standard/declarations.md` | yes. "Code" is defined below |
| The files adoption writes | `adopt-repo/references/repo-files.md` | yes |
| TO-SEC-2 names the deny rules; TO-SEC-1 covers personal configuration files | `standard/security.md` | yes |
| The exception marker and the debt file | `standard/rule-format.md`, "Debt" and "Exceptions" | yes |
| pre-commit `language: node` needs a root `package.json` with a `bin` | [research §1](../../research.md#1-pre-commit-with-language-node) | yes |
| A reusable workflow checks out its own code at `job.workflow_sha` | [research §2](../../research.md#2-github-actions-in-an-adopting-repository) | yes |

## Design for this phase

### The repository scope

- **Detected by the team-os block in the root `AGENTS.md`.** The first line names `repository (.)`. Monorepos with blocks in subfolders are out of this phase: only the root is read.
- **Core rules, their states and ids** come from the `index.json` shipped next to the validator, found from its own path. In a company repository it runs from the commit `core.lock` pins, so that index is the pinned core's.
- **Tests build each repository in a temporary git repository** from `tests/validator/fixtures/repo/`, as the other phases do. A fixture's `CLAUDE.md` is stored as `CLAUDE.fixture.md`, so no session loads it as instructions.
- **One summary line:** `repository: <level from adoption.json>, <n> errors, <n> warnings`.
- **The project standard** is the path in backticks after `project` on the block's Standard line. When the line says `project none`, or the folder does not exist, there is none. Otherwise it joins the standard checks (STD and AMD) at level `project`.
- **A repository has code** when git tracks, outside `node_modules/`, `vendor/` and `third_party/`, a file with a source extension: `.py`, `.js`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.jsx`, `.vue`, `.svelte`, `.go`, `.java`, `.kt`, `.rb`, `.php`, `.cs`, `.rs`, `.swift`, `.scala`, `.dart`, `.ex`, `.exs`, `.c`, `.cc`, `.cpp`, `.h`, `.hpp`, `.tf`, `.sql`, `.sh`.

### The block

, so a `${{ … }}` expression is not one. The same rule applies to the declarations of F4.
- **Required lines:**
  - Standard, Git identity for commits, and Review, always;
  - Verification policy and Configuration module, when the repository has code.
- **Each line's rule** is its template rule. A finding on a line takes that rule's state.
- **A block with a begin marker and no end marker** is REP-01.

### `adoption.json`

- **Path:** `.team-os/adoption.json`.
- **Fields the validator reads:**
  - `level`;
  - `company.prefix`;
  - `company.deny`: the deny rules this repository must hold, the core's defaults and the company's patterns;
  - `managed`: file paths and the sha256 of each file's content with line endings normalized to LF.
- **Missing, unreadable, or with a `company.deny` that is not a non-empty list:** REP-09.
- **Deny rules match** after removing a `./` right after `Read(`, so `Read(.env)` and `Read(./.env)` are the same. Extra deny and allow rules are fine. Managed and personal settings are not read.
- **Hashes are taken after every file adoption writes,** the pre-commit hook included. A project that edits a managed file gets a warning until `adopt-repo` runs again and records the new hash.

### Exceptions

- **A marker** is `team-os-exception: <id>` followed by attributes `reason="…"` (no quote inside), `decision=<token>` and `until=YYYY-MM-DD` or `until=never`, anywhere on a line.
- **Scanned files:** those git tracks, except markdown, files under `.team-os/`, and binary files (a zero byte in the first 8,000 bytes). Untracked and ignored files are not read.
- **The cross-checks with the rule's Exceptions field** (EXC-03 and EXC-04) apply to the project's own rules.
  - A Exceptions entry names its file in backticks, as `` `path` ``.
  - For core and company rules, a project cannot edit the rule. **The second place is the decision the marker names** (`decision=`), so the marker must carry it. `rule-format.md` says so, with ADR 0029, which the maintainer approves at the merge.
- **Known ids:**
  - the core's;
  - the project's;
  - any id with the company's prefix, which cannot be checked without the instance.

### Debt

- **A debt file** is `.team-os/debt/<ID>.txt`. Its entries are its non-empty lines that do not start with `#`. An entry may carry `until=YYYY-MM-DD`.
- **DEBT-01** compares the number of entries with the same file at the base. It needs a base, like PLG-01.
- **DEBT-03** compares the count with the rule's **Debt** field, for the project's own rules. It also fires for a debt file whose id is no known rule. A company-prefix id is accepted.
- **`until`** is a valid date or `never`; a malformed one is DEBT-02. An entry expires the day after its date.

### The checks

| Id | Fires when | Line | Severity |
|---|---|---|---|
| REP-01 | The block has no end marker, or lacks a required line | the begin marker | the line's rule |
| REP-02 | A block line holds `{{`, or an empty value | that line | the line's rule |
| REP-03 | `CLAUDE.md` exists and its first line is not `@AGENTS.md` | 1 | contract (ADR 0005) |
| REP-04 | `.claude/settings.json` is missing or unreadable, or has no `language` | 1, or the file's line 1 | TO-DCL-2 |
| REP-05 | A deny rule of `company.deny` is missing from `.claude/settings.json` | 1 | TO-SEC-2 |
| REP-06 | `REVIEW.md` is missing | `AGENTS.md`, the begin marker | TO-DCL-10 |
| REP-07 | `git check-ignore` says `CLAUDE.local.md` or `.claude/settings.local.json` would not be ignored | `.gitignore`, 1 | TO-SEC-1 |
| REP-08 | A managed file's hash differs from `adoption.json`, or the file is gone | 1 | always a warning |
| REP-09 | `adoption.json` is missing, unreadable, or `company.deny` is not a non-empty list | 1 | contract (ADR 0026) |
| EXC-01 | A marker without `reason` or `decision` | the marker | contract |
| EXC-02 | A marker whose id does not exist, or is not an id | the marker | contract |
| EXC-03 | A marker for a project rule whose **Exceptions** does not name its file | the marker | contract |
| EXC-04 | A project rule's **Exceptions** names a file that has no marker for it | the rule's Exceptions line | contract |
| EXC-05 | A marker whose `until` has passed | the marker | contract |
| DEBT-01 | A debt file with more entries than at the base | 1 | contract |
| DEBT-02 | An entry whose `until` has passed | that entry | contract |
| DEBT-03 | A project rule's **Debt** count differs from its debt file's entries; or a debt file names no known rule | the rule's Debt line, or the debt file's line 1 | contract |

### Running it in a company repository

- **pre-commit.**
  - A root `package.json`: `name` `team-os`, `private`, no dependencies, `bin` `team-os-validate` pointing to `plugins/team-os/scripts/validate.mjs`, and `engines.node` `>=22`.
  - A root `.pre-commit-hooks.yaml`: the hook `team-os-validator`, with `entry: team-os-validate`, `language: node`, `language_version: 24.16.0`, `pass_filenames: false` and `always_run: true`.
- **CI.** `.github/workflows/team-os-validate.yml`, `on: workflow_call`, with `contents: read`. The calling job must grant `contents: read` too. It:
  - checks out the caller with its full history;
  - checks out the core at `job.workflow_sha` into `.team-os-core`, and adds that folder to `.git/info/exclude` so the validator never reads it;
  - sets up Node 22;
  - runs the validator on the caller.
- **This repository's own CI calls the reusable workflow** as one more job. It is partly redundant with the `validator` job, and is kept because it proves the workflow's mechanics on every push: the checkout, the exclusion of `.team-os-core`, and the paths of annotations. This repository has no team-os block, so the REP, EXC and DEBT checks are proven by the tests, not by this job.
- **In pre-commit,** pre-commit stashes unstaged changes, so the working tree the validator reads is what is staged; untracked files are left out of the marker scan.
- **`language_version: 24.16.0`** is tested at level 3 below. If it fails, the hook pins 22.12.0, the version the research ran.
- **`adopt-repo` writes both,** and its `repo-files.md` shows them.

## Changes by file

| File | Change |
|---|---|
| `plugins/team-os/lib/repo.mjs` | New: the block's lines, the markers, the debt entries |
| `plugins/team-os/lib/declarations.mjs` | A placeholder is not preceded by `# F5 · repo · Plan

## Scope

- **In:**
  - the checks REP-01 to REP-09, EXC-01 to EXC-05 and DEBT-01 to DEBT-03 on an adopted repository;
  - the project standard that the team-os block declares;
  - how a company repository runs the validator: the root `package.json` and `.pre-commit-hooks.yaml`, and the reusable workflow.

  It covers AE23 to AE30.
- **Out:**
  - running the project's linters, tests or other guards (spec, out of scope);
  - checking that a declared value is right;
  - whether a project's own lines in `CLAUDE.md`, below the import, belong there.
- **Also fixes:**
  - **`adoption.json` gains `company.prefix` and `company.deny`** (D-5), and says how its hashes are taken. `adopt-repo/references/repo-files.md` is updated.
  - **`CLAUDE.md` leaves the managed hashes.** The project may add its own lines below the import, so a hash of the whole file would always drift. REP-03 checks the import line instead.
  - **The new check REP-09** (`adoption.json` itself), added to the spec as part of AE25.
  - **The exceptions and debt of core and company rules.** A project cannot edit those rules' **Exceptions** and **Debt** fields. So the cross-checks against the rule apply to the project's own rules only, and the record of a core or company rule's exception is its marker, with its `decision=`.
- **Visible result:**
  - a clean invented repository, "Acme shop", passes;
  - each seeded mistake is reported under its id;
  - the same validator runs on this repository through the reusable workflow.
- **Method:** tests first, and VERIFICATION.md before any code.

## Assumptions checked

| Assumption | How it was checked | Holds |
|---|---|---|
| An adopted repository carries the block between `<!-- team-os:begin -->` and `<!-- team-os:end -->` in `AGENTS.md` | `templates/repo/agents-block.md` | yes |
| The block's lines and their rules | The template: Standard (TO-DCL-1), Git identity (TO-DCL-3), Verification policy (TO-DCL-5), Configuration module (TO-DCL-7) and Review (TO-DCL-10) always; five optional lines | yes |
| TO-DCL-5 and TO-DCL-7 apply to repositories with code only | Their **Applies to** in `standard/declarations.md` | yes. "Code" is defined below |
| The files adoption writes | `adopt-repo/references/repo-files.md` | yes |
| TO-SEC-2 names the deny rules; TO-SEC-1 covers personal configuration files | `standard/security.md` | yes |
| The exception marker and the debt file | `standard/rule-format.md`, "Debt" and "Exceptions" | yes |
| pre-commit `language: node` needs a root `package.json` with a `bin` | [research §1](../../research.md#1-pre-commit-with-language-node) | yes |
| A reusable workflow checks out its own code at `job.workflow_sha` | [research §2](../../research.md#2-github-actions-in-an-adopting-repository) | yes |

## Design for this phase

### The repository scope

- **Detected by the team-os block in the root `AGENTS.md`.** The first line names `repository (.)`. Monorepos with blocks in subfolders are out of this phase: only the root is read.
- **Core rules, their states and ids** come from the `index.json` shipped next to the validator, found from its own path. In a company repository it runs from the commit `core.lock` pins, so that index is the pinned core's.
- **Tests build each repository in a temporary git repository** from `tests/validator/fixtures/repo/`, as the other phases do. A fixture's `CLAUDE.md` is stored as `CLAUDE.fixture.md`, so no session loads it as instructions.
- **One summary line:** `repository: <level from adoption.json>, <n> errors, <n> warnings`.
- **The project standard** is the path in backticks after `project` on the block's Standard line. When the line says `project none`, or the folder does not exist, there is none. Otherwise it joins the standard checks (STD and AMD) at level `project`.
- **A repository has code** when git tracks, outside `node_modules/`, `vendor/` and `third_party/`, a file with a source extension: `.py`, `.js`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.jsx`, `.vue`, `.svelte`, `.go`, `.java`, `.kt`, `.rb`, `.php`, `.cs`, `.rs`, `.swift`, `.scala`, `.dart`, `.ex`, `.exs`, `.c`, `.cc`, `.cpp`, `.h`, `.hpp`, `.tf`, `.sql`, `.sh`.

### The block

- **The block** starts at the first `<!-- team-os:begin -->` outside fenced code and ends at the next `<!-- team-os:end -->`. A second begin marker is REP-01.
- **A line** is `- **Label:** value`, as in the template. Indented lines below it continue the value. The trailing `(TO-DCL-n)` tag is not part of the value.
- **A placeholder** is `{{…}}` outside inline code, fences and comments, and not preceded by `# F5 · repo · Plan

## Scope

- **In:**
  - the checks REP-01 to REP-09, EXC-01 to EXC-05 and DEBT-01 to DEBT-03 on an adopted repository;
  - the project standard that the team-os block declares;
  - how a company repository runs the validator: the root `package.json` and `.pre-commit-hooks.yaml`, and the reusable workflow.

  It covers AE23 to AE30.
- **Out:**
  - running the project's linters, tests or other guards (spec, out of scope);
  - checking that a declared value is right;
  - whether a project's own lines in `CLAUDE.md`, below the import, belong there.
- **Also fixes:**
  - **`adoption.json` gains `company.prefix` and `company.deny`** (D-5), and says how its hashes are taken. `adopt-repo/references/repo-files.md` is updated.
  - **`CLAUDE.md` leaves the managed hashes.** The project may add its own lines below the import, so a hash of the whole file would always drift. REP-03 checks the import line instead.
  - **The new check REP-09** (`adoption.json` itself), added to the spec as part of AE25.
  - **The exceptions and debt of core and company rules.** A project cannot edit those rules' **Exceptions** and **Debt** fields. So the cross-checks against the rule apply to the project's own rules only, and the record of a core or company rule's exception is its marker, with its `decision=`.
- **Visible result:**
  - a clean invented repository, "Acme shop", passes;
  - each seeded mistake is reported under its id;
  - the same validator runs on this repository through the reusable workflow.
- **Method:** tests first, and VERIFICATION.md before any code.

## Assumptions checked

| Assumption | How it was checked | Holds |
|---|---|---|
| An adopted repository carries the block between `<!-- team-os:begin -->` and `<!-- team-os:end -->` in `AGENTS.md` | `templates/repo/agents-block.md` | yes |
| The block's lines and their rules | The template: Standard (TO-DCL-1), Git identity (TO-DCL-3), Verification policy (TO-DCL-5), Configuration module (TO-DCL-7) and Review (TO-DCL-10) always; five optional lines | yes |
| TO-DCL-5 and TO-DCL-7 apply to repositories with code only | Their **Applies to** in `standard/declarations.md` | yes. "Code" is defined below |
| The files adoption writes | `adopt-repo/references/repo-files.md` | yes |
| TO-SEC-2 names the deny rules; TO-SEC-1 covers personal configuration files | `standard/security.md` | yes |
| The exception marker and the debt file | `standard/rule-format.md`, "Debt" and "Exceptions" | yes |
| pre-commit `language: node` needs a root `package.json` with a `bin` | [research §1](../../research.md#1-pre-commit-with-language-node) | yes |
| A reusable workflow checks out its own code at `job.workflow_sha` | [research §2](../../research.md#2-github-actions-in-an-adopting-repository) | yes |

## Design for this phase

### The repository scope

- **Detected by the team-os block in the root `AGENTS.md`.** The first line names `repository (.)`. Monorepos with blocks in subfolders are out of this phase: only the root is read.
- **Core rules, their states and ids** come from the `index.json` shipped next to the validator, found from its own path. In a company repository it runs from the commit `core.lock` pins, so that index is the pinned core's.
- **Tests build each repository in a temporary git repository** from `tests/validator/fixtures/repo/`, as the other phases do. A fixture's `CLAUDE.md` is stored as `CLAUDE.fixture.md`, so no session loads it as instructions.
- **One summary line:** `repository: <level from adoption.json>, <n> errors, <n> warnings`.
- **The project standard** is the path in backticks after `project` on the block's Standard line. When the line says `project none`, or the folder does not exist, there is none. Otherwise it joins the standard checks (STD and AMD) at level `project`.
- **A repository has code** when git tracks, outside `node_modules/`, `vendor/` and `third_party/`, a file with a source extension: `.py`, `.js`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.jsx`, `.vue`, `.svelte`, `.go`, `.java`, `.kt`, `.rb`, `.php`, `.cs`, `.rs`, `.swift`, `.scala`, `.dart`, `.ex`, `.exs`, `.c`, `.cc`, `.cpp`, `.h`, `.hpp`, `.tf`, `.sql`, `.sh`.

### The block

, so a `${{ … }}` expression is not one. The same rule applies to the declarations of F4.
- **Required lines:**
  - Standard, Git identity for commits, and Review, always;
  - Verification policy and Configuration module, when the repository has code.
- **Each line's rule** is its template rule. A finding on a line takes that rule's state.
- **A block with a begin marker and no end marker** is REP-01.

### `adoption.json`

- **Path:** `.team-os/adoption.json`.
- **Fields the validator reads:**
  - `level`;
  - `company.prefix`;
  - `company.deny`: the deny rules this repository must hold, the core's defaults and the company's patterns;
  - `managed`: file paths and the sha256 of each file's content with line endings normalized to LF.
- **Missing, unreadable, or with a `company.deny` that is not a non-empty list:** REP-09.
- **Deny rules match** after removing a `./` right after `Read(`, so `Read(.env)` and `Read(./.env)` are the same. Extra deny and allow rules are fine. Managed and personal settings are not read.
- **Hashes are taken after every file adoption writes,** the pre-commit hook included. A project that edits a managed file gets a warning until `adopt-repo` runs again and records the new hash.

### Exceptions

- **A marker** is `team-os-exception: <id>` followed by attributes `reason="…"` (no quote inside), `decision=<token>` and `until=YYYY-MM-DD` or `until=never`, anywhere on a line.
- **Scanned files:** those git tracks, except markdown, files under `.team-os/`, and binary files (a zero byte in the first 8,000 bytes). Untracked and ignored files are not read.
- **The cross-checks with the rule's Exceptions field** (EXC-03 and EXC-04) apply to the project's own rules.
  - A Exceptions entry names its file in backticks, as `` `path` ``.
  - For core and company rules, a project cannot edit the rule. **The second place is the decision the marker names** (`decision=`), so the marker must carry it. `rule-format.md` says so, with ADR 0029, which the maintainer approves at the merge.
- **Known ids:**
  - the core's;
  - the project's;
  - any id with the company's prefix, which cannot be checked without the instance.

### Debt

- **A debt file** is `.team-os/debt/<ID>.txt`. Its entries are its non-empty lines that do not start with `#`. An entry may carry `until=YYYY-MM-DD`.
- **DEBT-01** compares the number of entries with the same file at the base. It needs a base, like PLG-01.
- **DEBT-03** compares the count with the rule's **Debt** field, for the project's own rules. It also fires for a debt file whose id is no known rule. A company-prefix id is accepted.
- **`until`** is a valid date or `never`; a malformed one is DEBT-02. An entry expires the day after its date.

### The checks

| Id | Fires when | Line | Severity |
|---|---|---|---|
| REP-01 | The block has no end marker, or lacks a required line | the begin marker | the line's rule |
| REP-02 | A block line holds `{{`, or an empty value | that line | the line's rule |
| REP-03 | `CLAUDE.md` exists and its first line is not `@AGENTS.md` | 1 | contract (ADR 0005) |
| REP-04 | `.claude/settings.json` is missing or unreadable, or has no `language` | 1, or the file's line 1 | TO-DCL-2 |
| REP-05 | A deny rule of `company.deny` is missing from `.claude/settings.json` | 1 | TO-SEC-2 |
| REP-06 | `REVIEW.md` is missing | `AGENTS.md`, the begin marker | TO-DCL-10 |
| REP-07 | `git check-ignore` says `CLAUDE.local.md` or `.claude/settings.local.json` would not be ignored | `.gitignore`, 1 | TO-SEC-1 |
| REP-08 | A managed file's hash differs from `adoption.json`, or the file is gone | 1 | always a warning |
| REP-09 | `adoption.json` is missing, unreadable, or `company.deny` is not a non-empty list | 1 | contract (ADR 0026) |
| EXC-01 | A marker without `reason` or `decision` | the marker | contract |
| EXC-02 | A marker whose id does not exist, or is not an id | the marker | contract |
| EXC-03 | A marker for a project rule whose **Exceptions** does not name its file | the marker | contract |
| EXC-04 | A project rule's **Exceptions** names a file that has no marker for it | the rule's Exceptions line | contract |
| EXC-05 | A marker whose `until` has passed | the marker | contract |
| DEBT-01 | A debt file with more entries than at the base | 1 | contract |
| DEBT-02 | An entry whose `until` has passed | that entry | contract |
| DEBT-03 | A project rule's **Debt** count differs from its debt file's entries; or a debt file names no known rule | the rule's Debt line, or the debt file's line 1 | contract |

### Running it in a company repository

- **pre-commit.**
  - A root `package.json`: `name` `team-os`, `private`, no dependencies, `bin` `team-os-validate` pointing to `plugins/team-os/scripts/validate.mjs`, and `engines.node` `>=22`.
  - A root `.pre-commit-hooks.yaml`: the hook `team-os-validator`, with `entry: team-os-validate`, `language: node`, `language_version: 24.16.0`, `pass_filenames: false` and `always_run: true`.
- **CI.** `.github/workflows/team-os-validate.yml`, `on: workflow_call`, with `contents: read`. The calling job must grant `contents: read` too. It:
  - checks out the caller with its full history;
  - checks out the core at `job.workflow_sha` into `.team-os-core`, and adds that folder to `.git/info/exclude` so the validator never reads it;
  - sets up Node 22;
  - runs the validator on the caller.
- **This repository's own CI calls the reusable workflow** as one more job. It is partly redundant with the `validator` job, and is kept because it proves the workflow's mechanics on every push: the checkout, the exclusion of `.team-os-core`, and the paths of annotations. This repository has no team-os block, so the REP, EXC and DEBT checks are proven by the tests, not by this job.
- **In pre-commit,** pre-commit stashes unstaged changes, so the working tree the validator reads is what is staged; untracked files are left out of the marker scan.
- **`language_version: 24.16.0`** is tested at level 3 below. If it fails, the hook pins 22.12.0, the version the research ran.
- **`adopt-repo` writes both,** and its `repo-files.md` shows them.

## Changes by file

| File | Change |
|---|---|
 |
| `plugins/team-os/standard/rule-format.md`, `docs/decisions/0029-…` | Where an exception to a higher level's rule is recorded |
| `plugins/team-os/scripts/checks/repo.mjs` | New: REP, EXC and DEBT checks |
| `plugins/team-os/scripts/checks/standard.mjs` | STD-12 also compares the project's prefix with `company.prefix` |
| `plugins/team-os/scripts/validate.mjs` | The repository scope, the project standard, code detection, `adoption.json`, and the summary |
| `package.json`, `.pre-commit-hooks.yaml` | New, at the root |
| `.github/workflows/team-os-validate.yml` | New: the reusable workflow |
| `.github/workflows/validate.yml` | A job that calls the reusable workflow on this repository |
| `plugins/team-os/skills/adopt-repo/references/repo-files.md` | `adoption.json`'s new fields and hash; the pre-commit hook and the workflow call |
| `tests/validator/fixtures/repo/` | New: the clean "Acme shop" repository, with a project standard, an exception and a debt file |
| `tests/validator/repo.test.mjs` | New: the tests below, written first |
| `docs/initiatives/validator/spec.md`, `design.md` | AE23 with conditional lines; AE25 with REP-09; AE26 through `git check-ignore`; AE27 without `CLAUDE.md`; AE28 with `decision`, and AE28 and AE29 scoped to project rules |
| `plugins/team-os/.claude-plugin/plugin.json` | Version 0.0.26 |
| `CHANGELOG.md`, `STATUS.md`, the initiative's `STATUS.md` | The phase |

## Tests

| Test | Covers | Kind |
|---|---|---|
| The clean Acme shop passes, naming the repository scope and the project standard | AE1 | new |
| REP-01: no end marker; a missing required line, warning by its rule. A repository without code needs no verification policy | AE23 | new |
| REP-02: a placeholder and an empty value | AE23 | new |
| REP-03: a `CLAUDE.md` that does not start with the import; none at all passes; lines of its own below the import pass | AE24 | new |
| REP-04: no settings file, no `language`; REP-05: a deny rule from `company.deny` missing | AE25 | new |
| REP-06: no `REVIEW.md`; REP-07: each of the two `.gitignore` lines missing | AE26 | new |
| REP-08: a managed file edited is a warning; CRLF against LF is no drift | AE27 | new |
| REP-09: no `adoption.json`; one without `company.deny` | AE25 | new |
| EXC-01 to EXC-05: each mistake; a core rule's marker with reason and decision passes; a marker in a markdown file is not read | AE28 | new |
| DEBT-01 with a base, DEBT-02 and DEBT-03 | AE29 | new |
| STD-12: a project prefix equal to the company's | AE10 | new |
| Each seeded case is seen to fail without its check | TO-TST-2 | new |
| The block: text before and after it passes; a second block, and a block only inside a code fence, are REP-01; `${{ … }}` in a line passes; `project none` passes | AE23 | new |
| CRLF in every text file of the repository, and a BOM or trailing space on `CLAUDE.md`'s first line, pass | AE24, portability | new |
| `*.local.md` and an anchored `/CLAUDE.local.md` in `.gitignore` pass | AE26 | new |
| An unreadable `settings.json`; `company.deny` as `[]` | AE25 | new |
| Markers: in a binary file, in an untracked file and in markdown are not read; a core rule's marker without `decision` fails; a company-prefix id passes | AE28 | new |
| Debt: a core rule's debt file is checked for `until`; an unknown id fails DEBT-03; `until=never` passes and a bad date fails; DEBT-01 is skipped with no base | AE29 | new |
| The validator run from another folder, pointed at the repository, finds the core rules through its own path | AE30 | new |
| The reusable workflow runs on this repository in CI | AE30 | new, level 3 |
| A local repository runs the hook through pre-commit, pinned to a commit of this repository | AE30 | new, level 3 |

## Risks

| Risk | Mitigation |
|---|---|
| Markers in documentation are read as real | Markdown is not scanned |
| A big repository makes the marker scan slow | One pass over tracked text files; measured on this repository |
| The reusable workflow reads its own checkout | `.team-os-core` is excluded through `.git/info/exclude`, and the job on this repository proves it |
| pre-commit's first run downloads Node | Documented in `repo-files.md`; about a minute and a half once |

## Independent review of this plan (2026-12-21, read-only)

| Finding | What changed |
|---|---|
| The plan did not say where core rules come from in a company repository | From the shipped index, found through the validator's own path, which is the pinned core's |
| This repository has no team-os block, so its CI job proves only the workflow's mechanics | Said; the tests prove the checks |
| `.gitignore` compared by literal lines would reject valid patterns and miss negations | `git check-ignore` |
| An empty `company.deny` would silence REP-05; deny rules compared literally | REP-09 requires a non-empty list; `./` normalized |
| Code detection missed common languages and counted vendored code | More extensions; vendored folders skipped |
| Block parsing was undefined for second blocks, fenced blocks, continued values and `${{ }}` | Defined, with tests |
| Debt files of unknown ids and malformed `until` dates passed | DEBT-03 and DEBT-02 extended |
| `language_version` 24.16.0 was untested | Tested at level 3, with 22.12.0 as the fallback |
| An exception to a core or company rule cannot be listed in that rule, which `rule-format.md` requires | The decision the marker names is the second place: ADR 0029, for the maintainer at the merge |
| AE23, AE26 and AE28 needed new wording | Updated |
