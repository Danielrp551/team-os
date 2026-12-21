# Architecture and data: the sources behind the ARC rules

**Date:** 2026-12-21.

**Method.** All sources were read raw (HTML or text fetched directly), on 2026-12-21. The first adopting company's figures come from its project standard (published 2026-10-27), and from a count made on its main branch on 2026-12-21.

**Legend:** [F] fact from the source · [I] interpretation.

## Patterns

- **Martin Fowler, "Parallel Change"** (martinfowler.com/bliki/ParallelChange.html)
  - [F] A change is broken into three phases: expand, migrate and contract.
  - [F] The code can be released in any of the three phases.
- **Transactional outbox** (microservices.io/patterns/data/transactional-outbox.html)
  - [F] The problem it solves is how to atomically update the database and send messages to a message broker, when two-phase commit is not an option.
- **Stripe, idempotent requests** (docs.stripe.com/api/idempotent_requests)
  - [F] Idempotency keys let a client retry safely without performing the same operation twice.
  - [F] Retries with the same key return the saved response.
- **Open Data Contract Standard** (github.com/bitol-io/open-data-contract-standard)
  - [F] A structure for data contracts, at version 3.2.0, under Apache 2.0.

## PostgreSQL

- **Documentation, client connection defaults.** [F] `lock_timeout` aborts a statement that waits longer than the limit to acquire a lock. Zero, the default, disables it. Setting it in `postgresql.conf` is not recommended, because it affects all sessions.
- **Documentation, `CREATE INDEX`.** [F] Concurrent builds are not supported on partitioned tables. The documented workaround is to build on each partition and then create the partitioned index.
- **Documentation, date/time types.** [F] A `timestamp with time zone` value is stored internally as UTC. The original zone is not retained.

## Storing time

- **PostgreSQL wiki, "Don't Do This"**
  - [F] Two entries: "Don't use timestamp (without time zone)", and "Don't use timestamp (without time zone) to store UTC times".
  - [F] The second one's reason: there is no way for the database to know that UTC is the intended zone of the column.
- **Django, time zones** (docs.djangoproject.com/en/stable/topics/i18n/timezones/)
  - [F] With time zone support enabled, Django stores datetimes in UTC in the database, uses aware objects internally, and converts to the user's zone in forms.
- **Google AIP-142, "Time and duration"**
  - [F] An absolute point in time uses `google.protobuf.Timestamp`.
  - [F] A civil date uses `google.type.Date`.
  - [F] A civil timestamp, optionally with a time zone, uses `google.type.DateTime`.
- **Jon Skeet, "Storing UTC is not a silver bullet"** (2019-03-27)
  - [F] Converting all local date-time data to UTC is overly broad advice for future and near-past events, because time zone rules change. IANA releases several rule changes each year.
  - [F] Machine-generated timestamps are instants, and storing them in UTC is entirely reasonable.
- **RFC 9557** (2024). [F] Extends the RFC 3339 timestamp format to carry additional information, including a time zone name.
- **Python, `datetime`.** [F] `datetime.utcnow()` is deprecated since version 3.12, in favor of `datetime.now()` with UTC.

## The first adopting company, measured 2026-12-21

- [F] About 200 naive and 130 aware date-time column declarations in the backend's modules. Counted with a text search, so the figures are approximate.
- [F] The modules created after its standard are fully aware.
- [F] 29 calls to `utcnow()`, the same count as at publication.
- [F] A scheduled send stores the time a person chose as a naive UTC instant, without the zone.
- [I] The anti-pattern is frozen debt, not fixed. New code follows the rule, which is principle 4 working as intended.
- [I] The risk of the scheduled-send case depends on whether the countries involved change their zone rules. That was not verified.
