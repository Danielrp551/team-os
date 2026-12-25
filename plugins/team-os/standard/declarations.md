# What each company and project declares

Level: core · Prefix: TO · Owner: the team-os maintainer
Scope: the choices the core leaves to each company and project, where each one is declared, and which rules and skills read it.

The key words MUST, MUST NOT, SHOULD, SHOULD NOT and MAY in this document are to be interpreted as described in BCP 14 (RFC 2119, RFC 8174) when, and only when, they appear in all capitals.

## Where declarations live

| Level | Where | Template |
|---|---|---|
| **Company** | `standard/declarations.md` in the company instance's plugin, with one section per declaration below | [`templates/instance/declarations.md`](../templates/instance/declarations.md) |
| **Project** | The team-os block of the repository's `AGENTS.md`, holding only what the project changes | [`templates/repo/agents-block.md`](../templates/repo/agents-block.md) |

- A project inherits every company declaration it does not change.
- The team-os block stays short, because agents load `AGENTS.md` in every session ([ADR 0023](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0023-declare-choices-in-the-instance-and-in-each-repositorys-team-os-block.md)).

### TO-DCL-1 · The standard's owners and places

- **Rule:**
  - A company MUST declare its prefix, the owner of its standard, and where that standard lives.
  - Each project MUST declare its prefix, the path of its standard, and its lead.
- **Why:** The three levels, the approval model of [ADR 0014](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0014-one-owner-approves-what-binds.md) and the id scheme of [`rule-format.md`](rule-format.md) all depend on these values.
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** guard: the validator: INS-01 and INS-02 check the declaration in the instance, REP-01 and REP-02 in each team-os block, and STD-12 that no two prefixes collide
- **Applies to:** every company instance and every repository
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer). Edited 2026-12-21 (editorial: its guard exists in the validator).

### TO-DCL-2 · Languages

- **Rule:** A company MUST declare the language people read: documents, pull requests, interface text and the agent's replies. Its repositories MUST set Claude Code's `language` setting to match. A project MAY declare a different language for its own documents.
- **Why:**
  - [TO-COD-1](code.md#to-cod-1--code-is-written-in-english) and every skill write human-facing text in the declared language.
  - Anthropic recommends stating the response language explicitly, instead of leaving the model to infer it (build-with-claude/multilingual-support, consulted 2026-12-20).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** guard: the validator: INS-01 and INS-02 check the declaration, and REP-04 the `language` setting
- **Applies to:** every company instance and every repository
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer). Edited 2026-12-21 (editorial: its guard exists in the validator).

### TO-DCL-3 · Git conventions

- **Rule:** A company MUST declare:
  - its branch model;
  - its shared branches;
  - the branches that deploy on push;
  - its commit message format and language;
  - whether commits carry a co-author line.

  Each repository MUST declare the git identity its commits use.
- **Why:** [TO-GIT-1](git.md#to-git-1--check-the-git-identity-before-the-first-commit), [TO-GIT-4](git.md#to-git-4--never-rewrite-a-shared-branch) and [TO-GIT-8](git.md#to-git-8--the-subject-says-what-changed-the-body-says-why) read these values.
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** guard: the validator: INS-01 and INS-02 check the declaration, and REP-01 and REP-02 the identity line of each team-os block. The identity check of TO-GIT-1, still to build, will read it
- **Applies to:** every company instance and every repository
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer). Edited 2026-12-21 (editorial: its guard exists in the validator).

### TO-DCL-4 · Where work is tracked

- **Rule:** A company MUST declare where these live:
  - tickets;
  - initiatives;
  - analyses;
  - incidents and postmortems.

  A project MAY declare its own places.
- **Why:**
  - `resolve-issue`, `build-system`, `run-analysis` and `handle-incident` open and update these records.
  - [TO-WRK-9](work.md#to-wrk-9--status-lives-in-one-place-updated-with-the-change) asks for status in one place.
  - In the first adopting company, the agent instruction files of its repositories had diverged ([ADR 0007](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0007-limit-v1-to-standard-methodologies-tools-and-instance-template.md)).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** guard: the validator: INS-01 and INS-02 check the declaration, and REP-02 the optional line of each team-os block
- **Applies to:** every company instance and every repository
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer). Edited 2026-12-21 (editorial: its guard exists in the validator).

### TO-DCL-5 · The verification policy

- **Rule:** Each project MUST declare its verification policy:
  - where tests may run: locally, in CI, or only in a shared gate;
  - what counts as the verdict;
  - what is never run, and where.
- **Why:**
  - The testing area and the methods of `resolve-issue` and `build-system` follow this policy.
  - One project of the first adopting company forbids running tests locally (project standard, 2026-10-27). The second adopting team runs a local gate before every commit. So the policy is per project.
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** guard: the validator: REP-01 and REP-02 check the team-os block of each repository with code
- **Applies to:** every repository with code
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer). Edited 2026-12-21 (editorial: its guard exists in the validator).

### TO-DCL-6 · Production

- **Rule:** A company MUST declare, in its incident runbook:
  - its platforms;
  - how it deploys and rolls back;
  - the incident channel and the severity thresholds;
  - who can lead an incident;
  - the production command patterns that require authorization.

  A project MAY add its own systems.
- **Why:** The operations area, `handle-incident`, and the production-command hook of [TO-WRK-6](work.md#to-wrk-6--production-only-with-explicit-authorization) read the runbook ([template](../templates/instance/incident-runbook.md)).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** guard: the validator: INS-01 and INS-02 check the declaration, and INS-05 the runbook. The production guard of the team-os plugin reads its command patterns
- **Applies to:** every company instance
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer). Edited 2026-12-21 (editorial: its guard exists in the validator). Edited 2026-12-24 (editorial: its hook exists).

### TO-DCL-7 · What feeds the guards

- **Rule:** A company MUST declare:
  - the market literals forbidden in its code;
  - the patterns of files that hold credentials;
  - its secret manager.

  Each project MUST declare its configuration module. It MAY declare size limits other than the defaults.
- **Why:** The guards of [TO-COD-3](code.md#to-cod-3--no-market-data-written-in-the-code), [TO-COD-4](code.md#to-cod-4--configuration-enters-through-one-door), [TO-COD-8](code.md#to-cod-8--new-files-and-functions-stay-under-the-declared-size), [TO-SEC-1](security.md#to-sec-1--no-credential-in-the-repository-the-agents-configuration-or-the-conversation) and [TO-SEC-2](security.md#to-sec-2--the-agent-cannot-read-credential-files) read these values.
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** guard: the validator: INS-01 and INS-02 check the declaration, and REP-01 and REP-02 the configuration module of each team-os block. The credential guard of the team-os plugin reads the credential patterns; the guards that read the rest are still to build
- **Applies to:** every company instance and every repository with code
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer). Edited 2026-12-21 (editorial: its guard exists in the validator). Edited 2026-12-24 (editorial: its hook exists).

### TO-DCL-8 · The toolbox

- **Rule:** A company MUST declare:
  - the plugins its people need, possibly bundled by role;
  - which tool to use for which kind of work;
  - where its code patterns live;
  - the domain sources for research;
  - the model and effort its subagents use.
- **Why:**
  - [ADR 0022](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0022-keep-each-companys-toolbox-and-patterns-in-its-instance.md) puts the toolbox and the patterns in the instance.
  - The [working method](working-method.md) reads the domain sources.
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** guard: the validator: INS-01 and INS-02 check the declaration, and INS-04 that the core is depended on without a version. Matching the declared plugins with the instance plugin's dependencies is still to build
- **Applies to:** every company instance
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer). Edited 2026-12-21 (editorial: its guard exists in the validator, in part).

### TO-DCL-9 · LLM providers

- **Rule:** A company that builds LLM features MUST declare:
  - its providers;
  - the models allowed;
  - what data each provider may receive.
- **Why:** The [LLM area](llm.md) pins models and keeps identity and data in their place, which needs these values.
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** guard: the validator: INS-02 checks the section when the instance has one. The model retirement warning, still to build, will read it
- **Applies to:** every company instance with LLM features
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer). Edited 2026-12-21 (editorial: its guard exists in the validator).

### TO-DCL-10 · Review

- **Rule:** A company MUST declare who knows each sensitive area, for human review. Each repository MUST have its `REVIEW.md` ([template](../templates/repo/REVIEW.md)).
- **Why:** The sensitive level of `review-code` requires a human who knows the area. Claude Code's code review reads `REVIEW.md` from the repository root ([ADR 0017](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0017-reuse-the-built-in-review-and-add-conformance-and-validation.md)).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** guard: the validator: INS-01 and INS-02 check the declaration, and REP-06 the presence of `REVIEW.md`
- **Applies to:** every company instance and every repository
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer). Edited 2026-12-21 (editorial: its guard exists in the validator).
