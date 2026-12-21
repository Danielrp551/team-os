# Rule format

Every level of the standard (core, company and project) writes its rules in this format, so people, agents and the validator read them the same way ([ADR 0021](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0021-write-each-rule-as-a-block-with-strength-state-and-a-ratchet.md)).

## The document

Each area file starts with a header and this sentence:

```markdown
# <Area name>

Level: <core / company / project> · Prefix: <TO / company prefix / project prefix> · Owner: <person or role>
Scope: <what this area covers>

The key words MUST, MUST NOT, SHOULD, SHOULD NOT and MAY in this document are to be interpreted as described in BCP 14 (RFC 2119, RFC 8174) when, and only when, they appear in all capitals.
```

In lowercase, those words carry no normative weight.

## The rule

```markdown
### <ID> · <the rule as a short sentence>

- **Rule:** <the requirement, using MUST / MUST NOT / SHOULD / SHOULD NOT / MAY>
- **Why:** <the reason, with dated evidence: an incident, a measurement, or a source>
- **Strength:** MUST / SHOULD · **State:** warn / block (since YYYY-MM-DD)
- **Enforced by:** guard: <name> / hook: <name> / to build: <what> / review
- **Applies to:** <paths, globs or kinds of change, or "all">
- **Debt:** none / <count> on YYYY-MM-DD, frozen in `.team-os/debt/<ID>.txt`
- **Exceptions:** none / <file: reason, decision, until>
- **Varies:** <the higher-level ID it varies, and why>   (only for variants)
- **History:** Added YYYY-MM-DD (<decision>). <amendments, newest last>
```

## Ids

- **The format is `<prefix>-<AREA>-<n>`**, for example `TO-TST-2`.
  - The core uses the prefix `TO`.
  - Each company and each project declares its own prefix, and the validator checks that no two collide.
  - Rules that already existed before adoption may keep their ids as project rules.
- **An id is never reused and never renumbered.** A retired rule stays in place as a tombstone:

  ```markdown
  ### TO-OPS-4 · Retired
  - **Retired:** YYYY-MM-DD (<decision>), approved by <who>. <why>. Replaced by <ID>, if any.
  ```

## Strength and state

These are two separate axes.

| Strength | Meaning |
|---|---|
| **MUST** | A requirement. Not meeting it is a violation |
| **SHOULD** | A recommendation. It may be set aside, with the reason written down where it is set aside |

| State | Meaning |
|---|---|
| **warn** | Violations are reported, but do not block a merge |
| **block** | Violations block a merge |

**A SHOULD never blocks.** A MUST starts at `warn`. It moves to `block` only with all three of these:
- the owner's approval;
- a date;
- its guard, in the same change.

## Enforced by

| Kind | Meaning |
|---|---|
| `guard: <name>` | A test, a lint rule, or a CI check that fails on a violation, named so it can be found |
| `hook: <name>` | A Claude Code hook that blocks or asks before the action |
| `to build: <what>` | The enforcer is decided but does not exist yet |
| `review` | The discipline of whoever reviews: the weakest kind |

A MUST always names one of these. A guard follows the testing rules: it is seen to fail before it is trusted ([TO-TST-2](testing.md#to-tst-2--a-test-or-guard-is-seen-to-fail-before-it-is-trusted)), and it fails when its scan finds nothing to check ([TO-TST-3](testing.md#to-tst-3--a-guard-scans-and-fails-when-its-scan-is-empty)).

## Debt: a two-sided ratchet

Existing violations are frozen in a versioned file per rule and per repository: `.team-os/debt/<ID>.txt`.
- Each line identifies one violation by its file and a stable signature, never by line number.
- The guard fails **when a new violation appears**.
- The guard also fails **when a listed entry no longer violates the rule** and was not removed.
- So the list can only shrink.

Further rules:
- **The freeze is taken when the rule is promoted to `block`.**
- **Freezing again,** which accepts new debt, is a loosening, so it requires the owner's approval.
- **A single entry may carry an `until=YYYY-MM-DD` date,** and the guard fails once that date has passed.

## Exceptions

An exception is recorded in two places, and the validator cross-checks them in both directions:

1. **In the code**, as a comment next to the exception:

   ```
   team-os-exception: <ID> reason="<why>" decision=<reference> until=<YYYY-MM-DD / never>
   ```

2. **In the rule**, under **Exceptions**.

The check fails when:
- a marker has no reason, decision or date;
- a marker is missing from the rule's list;
- a listed exception has no marker;
- an exception's date has passed.

**A project cannot edit a rule of the core or of the company.** For those rules, the second place is the decision record the marker names in `decision=`, and the validator checks the marker alone ([ADR 0029](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0029-record-an-exception-to-a-higher-levels-rule-in-its-marker-and-decision.md)). The same holds for debt: a debt file of a higher level's rule is checked for growth and expiry, not against a count.

## Variants

A company or project rule that changes a rule from a higher level declares it under **Varies**, with the higher ID and the reason.
- A **stricter** variant needs no approval.
- A **looser** variant needs the owner's approval.
- An id never takes on a different meaning: a variant gets its own id at its own level.

## Amendments

| Class | What changes | How |
|---|---|---|
| **Editorial** | Wording or clarity, not meaning | Edited directly |
| **Tighten** | The rule demands more | Recorded in **History**. It goes back to `warn` if its guard does not cover the new demand yet |
| **Loosen** | The rule demands less | Needs the owner's approval. **History** records: "Amended YYYY-MM-DD by <decision>, approved by <who>. Previously: "<old text>"." |
| **Change of meaning** | It becomes a different rule | Retire the id, and add a new rule |

A new rule needs measured, dated evidence for its **Why**.

The flow that carries any of these changes, from request to release, is the `amend-standard` skill ([ADR 0027](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0027-amend-the-standard-through-one-classified-recorded-flow.md)).

## The index

The validator generates `index.json` from the rule blocks. It holds, for each rule:
- its id, level, area and title;
- its strength and state;
- what enforces it, and what it applies to.

Agents and tools read the index instead of loading every area. Nobody writes it by hand.

## What the validator checks

The validator is `scripts/validate.mjs` in the plugin: `node ${CLAUDE_PLUGIN_ROOT}/scripts/validate.mjs [<path>]`. Each check has an id, listed in the [validator's design](https://github.com/Danielrp551/team-os/blob/main/docs/initiatives/validator/design.md#the-checks).

**It checks today:**
- the header of each area file, with its level, its prefix and the BCP 14 sentence;
- that every rule has every required field;
- that ids follow the format, match their file's prefix, and are unique;
- that normative words appear in capitals;
- that every rule names one of the four kinds of enforcer, and that a `block` rule has a date and a guard or a hook;
- tombstones, variants, and prefixes that collide between levels;
- that `index.json` matches the rule blocks;
- links and anchors;
- against a base (`--base`, pre-commit or CI): that no rule or tombstone disappears, no retired id comes back, every change carries a new dated History entry, History only grows, and the entries the owner approves name who approved. A promotion, a demotion, a MUST that becomes a SHOULD and a debt that grows each need their own entry;
- in an adopted repository: that exceptions match in both directions and none has expired, and that debt files only shrink, match their count and have not expired.

It also lists the MUST rules enforced by `review` or `to build`, as the queue of guards to build.

**Not checked by a machine:** whether a change of wording loosens a rule, and whether a variant is looser.
