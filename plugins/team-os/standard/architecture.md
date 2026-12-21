# Architecture and data

Level: core · Prefix: TO · Owner: the team-os maintainer
Scope: how systems change their schema, keep their invariants, talk to providers and to each other, decide identity, store time and money, run heavy data work, and split their layers.

The key words MUST, MUST NOT, SHOULD, SHOULD NOT and MAY in this document are to be interpreted as described in BCP 14 (RFC 2119, RFC 8174) when, and only when, they appear in all capitals.

Rules that only hold for one database or one framework belong to the company or project level. Examples are concurrent index builds per partition, or the driver's parameter limit.

### TO-ARC-1 · Migrations are additive

- **Rule:** A schema migration MUST be additive: expand, migrate, then contract. A destructive step, such as dropping or renaming a column or table, MUST go in a later deploy, once no old revision is serving. A new `NOT NULL` column MUST carry a server default.
- **Why:**
  - During a rollout the old revision keeps serving against the already migrated database (first adopting company, project standard, 2026-10-27).
  - Martin Fowler's "Parallel Change" breaks a change into three phases, "expand, migrate, and contract" (martinfowler.com, consulted 2026-12-21).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** to build: a migration check that flags drops, renames and `NOT NULL` without a default
- **Applies to:** every schema migration
- **Debt:** none at the core level
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-ARC-2 · Invariants live in the database

- **Rule:** An integrity invariant MUST be declared in the database, as a `CHECK`, `UNIQUE` or foreign key constraint, and MUST have a test. The application model MUST declare every constraint that exists in the database.
- **Why:** In the first adopting company, a unique index existed in production and not in the model, and a bug escaped through that gap (project standard, 2026-10-27).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** to build: a check that compares the database catalog with the models
- **Applies to:** every table
- **Debt:** none at the core level
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-ARC-3 · No transaction stays open across a network call

- **Rule:** A database transaction MUST NOT stay open while the code calls the network: a provider, a queue, another service or an LLM. The code MUST commit first.
- **Why:** In the first adopting company, a 12-hour incident left 37 of 44 database connections busy (project standard, 2026-10-27).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** all code that holds a transaction
- **Debt:** none at the core level
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-ARC-4 · Output to a provider goes through an outbox

- **Rule:** A message or call to an external provider MUST be prepared inside the transaction, sent after the commit, and reconciled. Its receipts MUST be unique on the provider's key.
- **Why:**
  - A retry cannot send the same message twice (first adopting company, project standard, 2026-10-27).
  - The transactional outbox pattern addresses how "to atomically update the database and send messages to a message broker" (microservices.io, consulted 2026-12-21).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every external effect: messages, payments, notifications, writes to other systems
- **Debt:** none at the core level
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-ARC-5 · A write that can be retried is idempotent

- **Rule:** A write that can be retried, such as a webhook, a task, a batch or an API call, MUST carry an idempotency key or a unique batch id, and a duplicate MUST be ignored.
- **Why:**
  - The first adopting company delivers data between systems in batches with a unique id (project standard, 2026-10-27).
  - Stripe's API uses idempotency keys "for safely retrying requests without accidentally performing the same operation twice" (docs.stripe.com, consulted 2026-12-21).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every retried write
- **Debt:** none at the core level
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-ARC-6 · One writer per table and column

- **Rule:** Each table and each column MUST have a single writer, declared where it is defined, for example in its comment. Another system MUST feed it through a contract, never by writing underneath the owning application.
- **Why:** In the first adopting company (project standard, 2026-10-27):
  - a schema change broke its data platform silently;
  - writes made from outside skipped the application's guards.

  This is principle 2 of the [standard](README.md#principles).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** to build: a check that every table declares its writer
- **Applies to:** every table
- **Debt:** none at the core level
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-ARC-7 · Every interface between systems has a versioned contract

- **Rule:** An interface between systems MUST have a versioned contract that states:
  - its fields and types;
  - its grain and key;
  - its freshness;
  - its writer.

  The contract MUST be validated on both sides, and an incompatible change MUST be a new version.
- **Why:**
  - In the first adopting company, an implicit contract broke twice in one month (project standard, 2026-10-27).
  - Its data team already uses the Open Data Contract Standard, an Apache 2.0 standard for data contracts, at version 3.2.0 (bitol-io/open-data-contract-standard, consulted 2026-12-21).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** to build: contract validation in the CI of both repositories
- **Applies to:** every interface between systems
- **Debt:** none at the core level
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-ARC-8 · Identity is decided in one place, and keys are never transformed

- **Rule:** The identity of an entity, such as a customer or an account, MUST be decided in a single place. Its keys MUST pass through unchanged: no padding, trimming or change of case.
- **Why:** In the first adopting company (project standard, 2026-10-27):
  - three places decided identity;
  - a zero-padding step turned a real id into a false one.
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every identity and key
- **Debt:** none at the core level
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-ARC-9 · Instants are stored in UTC with a time zone-aware type

- **Rule:** An instant that has happened, or a machine timestamp, MUST be stored in UTC in a time zone-aware type, such as `timestamptz`. A calendar day MUST be stored as a date. A time zone-aware value MUST NOT be compared with a naive one without an explicit conversion.
- **Why:**
  - The PostgreSQL wiki's "Don't Do This" says not to use `timestamp` without time zone, including to store UTC, because "there is no way for the database to know that UTC is the intended timezone" (wiki.postgresql.org, consulted 2026-12-21).
  - Django stores datetimes in UTC with time zone-aware objects (docs.djangoproject.com, consulted 2026-12-21).
  - Google's AIP-142 uses a UTC timestamp for an absolute point in time and a date type for a civil date (google.aip.dev/142, consulted 2026-12-21).
  - In the first adopting company, naive and aware columns coexist: about 200 naive and 130 aware column declarations, measured 2026-12-21. A recent fix had to pass a naive value because the driver refused an aware one against a naive column.
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** to build: a check that flags new date-time columns without a time zone
- **Applies to:** every stored date and time
- **Debt:** none at the core level. Each project freezes its own
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-ARC-10 · Money is a decimal with its currency

- **Rule:** An amount of money MUST be a decimal type, in the database and in the code, with its ISO 4217 currency next to it. A missing amount MUST stay missing: `NULL` is not zero.
- **Why:** In the first adopting company (project standard, 2026-10-27):
  - a cost stored as a float lost cents;
  - a missing amount was shown as a zero.
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** to build: a check that flags float types on amounts
- **Applies to:** every amount of money
- **Debt:** none at the core level
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-ARC-11 · Heavy data work runs in bounded batches

- **Rule:** Heavy work on data, such as a backfill, an index build or a bulk load, MUST run:
  - in batches with a time ceiling;
  - with a lock timeout;
  - outside the migration that changes the schema;
  - never in the same transaction as live traffic.
- **Why:**
  - In the first adopting company, on 2026-09-22, a backfill took locks on 105,542 rows and blocked live queries for 537 seconds (project standard, 2026-10-27).
  - In PostgreSQL, `lock_timeout` aborts a statement that waits too long for a lock, and is off by default (postgresql.org/docs, consulted 2026-12-21).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every backfill, index build and bulk load
- **Debt:** none at the core level
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-ARC-12 · The project declares its layers

- **Rule:** A project SHOULD declare its layers and what each one may do. The transport layer SHOULD validate, delegate and respond. It SHOULD NOT query the database or commit.
- **Why:** In the first adopting company's backend, routers held 44 commits and 20 direct queries. 212 services ran SQL directly, and only 97 of 435 used a repository (project standard, 2026-10-27).
- **Strength:** SHOULD · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every project with code
- **Debt:** none at the core level
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-ARC-13 · An error is retryable only if a retry can change the result

- **Rule:** An interface SHOULD answer with a retryable error only when a retry can change the result. Otherwise it SHOULD answer with the reason, and not ask for another attempt.
- **Why:** In the first adopting company, 393 of 400 server errors on an internal endpoint came from one unrecoverable cause, and the queue kept retrying them (project standard, 2026-10-27).
- **Strength:** SHOULD · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every interface called by a queue or a retrying client
- **Debt:** none at the core level
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-ARC-14 · A future local event keeps its local time and zone

- **Rule:** A future event a person set in local time, such as a scheduled send or an appointment, SHOULD store the local date and time together with its IANA time zone. The instant SHOULD be computed when it is due, or recomputed when the zone's rules change.
- **Why:**
  - Jon Skeet: converting future local times to UTC when storing them is "overly broad", because "time zone rules change". Storing UTC is right for machine-generated timestamps ("Storing UTC is not a silver bullet", 2019-03-27, consulted 2026-12-21).
  - RFC 9557 (2024) extends the internet timestamp format to carry a time zone name.
  - In the first adopting company, a scheduled send stores the person's chosen time as a naive UTC instant, without the zone it was chosen in (measured 2026-12-21).
- **Strength:** SHOULD · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every future event set in local time
- **Debt:** none at the core level
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).
