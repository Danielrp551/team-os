# Operations

Level: core · Prefix: TO · Owner: the team-os maintainer
Scope: how changes reach production and are verified there, how mass actions and infrastructure changes are guarded, how interface changes are ordered, and how alerts, temporary resources and logs are kept useful.

The key words MUST, MUST NOT, SHOULD, SHOULD NOT and MAY in this document are to be interpreted as described in BCP 14 (RFC 2119, RFC 8174) when, and only when, they appear in all capitals.

How each company deploys, on which platform, and where its runbook lives are declared under DCL. Containing an incident is the method of `handle-incident`. Authorization for production actions is [TO-WRK-6](work.md#to-wrk-6--production-only-with-explicit-authorization).

### TO-OPS-1 · Build once, and promote the same artifact

- **Rule:** An artifact MUST be built once and promoted unchanged, by its digest, through every environment. Production MUST NOT get a separate build.
- **Why:**
  - The Twelve-Factor App strictly separates the build, release and run stages. Every release has a unique id and "cannot be mutated once it is created" (12factor.net/build-release-run, consulted 2026-12-21).
  - The first adopting company promotes to production the same digest that passed its test environment (project standard, 2026-10-27).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every deploy
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-OPS-2 · Release without traffic, and roll back by moving traffic

- **Rule:** A release MUST first be deployed without traffic, and traffic then moved to it, partially at first when the risk calls for it. A rollback MUST move traffic back or turn off a flag. It MUST NOT revert the database schema.
- **Why:**
  - This is the first adopting company's deploy procedure (project standard, 2026-10-27).
  - Google defines canarying as "a partial and time-limited deployment of a change in a service and its evaluation", used to decide whether to proceed (sre.google/workbook/canarying-releases, consulted 2026-12-21).
  - Reverting a schema conflicts with additive migrations ([TO-ARC-1](architecture.md#to-arc-1--migrations-are-additive)).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every production release and rollback
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-OPS-3 · After a deploy, verify what actually serves

- **Rule:** After a deploy, the session MUST check three things:
  - the revision serving traffic is the artifact that was built;
  - the schema is at its latest migration;
  - the behavior holds on a real record.

  What runs MUST be asked of the platform, not inferred from a branch.
- **Why:**
  - In the first adopting company, production ran a commit that was not in its branch, and an exit code did not prove the change was in (project standard, 2026-10-27).
  - This is [TO-WRK-4](work.md#to-wrk-4--verify-against-the-real-state-and-give-every-figure-its-query), applied to deploys.
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** to build: a post-deploy check of the serving revision and the schema version
- **Applies to:** every deploy
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-OPS-4 · A mass action counts who it reaches, and asks first

- **Rule:** An action that reaches real people or customers in bulk, such as sending, resuming or publishing, MUST first count who it would reach. It MUST then ask for explicit confirmation.
- **Why:** In the first adopting company, on 2026-09-29, 71 messages reached customers after an unauthorized "resume" of a paused send (project standard, 2026-10-27).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every bulk action on real people or customers
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-OPS-5 · Read the plan before deploying infrastructure

- **Rule:** Before deploying infrastructure or job definitions, the session MUST read the plan: what it creates, what it deletes, and what it turns back on.
- **Why:**
  - In the first adopting company, one deploy deleted two production jobs, and another turned a paused one back on (project standard, 2026-10-27).
  - Terraform's `plan` "lets you preview the changes that Terraform plans to make to your infrastructure" (developer.hashicorp.com, consulted 2026-12-21).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every infrastructure and job deploy
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-OPS-6 · Interface changes deploy in order

- **Rule:** When an interface is added, the server MUST be deployed before the client that uses it. When an interface is removed, the client MUST stop using it before the server removes it.
- **Why:**
  - In the first adopting company, an old frontend kept calling endpoints that had been removed (project standard, 2026-10-27).
  - This is the expand-and-contract of [TO-ARC-1](architecture.md#to-arc-1--migrations-are-additive), applied to an API.
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every change to an interface between a server and its clients
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-OPS-7 · Every alert names who reads it

- **Rule:** An alert MUST name the person or role that reads it and acts on it. A check that nobody will read MUST become a test or a guard instead.
- **Why:**
  - In the first adopting company, 117 notices reached a mailbox nobody read in 30 days (project standard, 2026-10-27).
  - Google's SRE book: "Every page should be actionable" (sre.google/sre-book/monitoring-distributed-systems, consulted 2026-12-21).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every alert
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-OPS-8 · Nothing temporary is left behind

- **Rule:** A temporary resource MUST have an owner and a deletion date, and MUST be removed by that date. Examples are test resources, deploy tags, backups and staging tables.
- **Why:** In the first adopting company (project standard, 2026-10-27):
  - 20 backups and staging tables sat in the main production schema;
  - forgotten deploy tags kept more than a hundred idle instances running, at a daily cost.
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** to build: a cleanup check that reports what has expired
- **Applies to:** every temporary resource
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-OPS-9 · Logs give the reason, and watched events have stable names

- **Rule:** A log message SHOULD state the reason for what happened, not only the type of error. An event that an alert watches SHOULD have a stable name, published in the alert catalog the project declares.
- **Why:** In the first adopting company, 11 markers were emitted as loose text and were not published (project standard, 2026-10-27).
- **Strength:** SHOULD · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every log message and every watched event
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).
