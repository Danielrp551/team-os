# F3 · amendments · Plan

## Scope

- **In:** the checks AMD-01 to AMD-07, which compare each standard folder with the base that F2 built. They cover AE16 to AE19, and two more criteria, AE33 and AE34, added below.
- **Out:**
  - exceptions and debt, which live in code repositories, in F5;
  - what a machine cannot tell: whether a change of wording loosens a rule, and whether a variant is looser. They stay with review (`amend-standard`);
  - edits to an area file's header: level, prefix, owner, scope. STD-03 already catches ids that no longer match the prefix.
- **Also fixes:**
  - **The `Retired` line names who approved** (decision D-5).
    - `rule-format.md`: the tombstone example.
    - `amend-standard/references/classes.md`: the Retire row.
    - Both now write `Retired YYYY-MM-DD (<decision>), approved by <who>. <why>. Replaced by <id>, if any.`
  - **Two new criteria.** `classes.md` already requires both, and no criterion covered them:
    - **AE33:** a rule that is new against the base has an `Added` entry;
    - **AE34:** a change a machine can classify carries the entry its class needs, and History is append-only.
  - **AE19's wording:** a tombstone has no History field, so its approver goes in the `Retired` line. `Redacted` also needs the owner.
- **Visible result:** a rule changed without a history entry fails pre-commit and CI under AMD-01, as ADR 0027 asks.

## Assumptions checked

| Assumption | How it was checked | Holds |
|---|---|---|
| The base is available in pre-commit and in CI | F2: the push to `main` compared with the commit before it | yes |
| History entries start with a verb and a date | `classes.md`: Added, Edited, Tightened, Amended, Promoted, Re-frozen, Retired; ADR 0025: Redacted | yes |
| The core standard has no tombstone and no amendment yet | `index.json`: 0 retired; every History is one `Added` entry | yes. The real repository passes, and the checks are tested on fixtures |
| Files at the base can be listed | `git ls-tree -r -z --name-only <sha> -- <dir>` | yes. The base gains `list(dir)` |

## Design for this phase

### What is compared

- **Each standard folder** found now is compared with the same folder at the base, read through `base.list(dir)` and `base.show(path)`.
- **Blocks are matched by id alone,** across the folder. Moving a rule to another area file is not a change in itself. Blocks whose id does not parse are left to STD-03.
- **A rule's compared text** is its block, from the heading to the next heading, without its **Exceptions** and **Debt** fields:
  - lines with trailing whitespace removed;
  - trailing blank lines dropped;
  - line endings normalized.

  Exceptions and debt change through their own records: the exception marker (F5) and the debt rules below. `classes.md` asks no History entry for them.

### History entries

- **The History field is read with quoted text blanked,** so the `Previously: "…"` of an amendment never starts an entry.
- **An entry starts at a verb followed by a date,** either at the start of the field or after `. `, `; ` or a line break:
  - the verbs are `Added`, `Edited`, `Tightened`, `Amended`, `Promoted`, `Re-frozen`, `Retired` and `Redacted`;
  - the date is `YYYY-MM-DD`.

  An entry runs until the next entry starts, or the end of the field.
- **Entries are compared per rule,** as texts with whitespace collapsed.
- **A new entry** is one that appears more times now than at the base. It counts only when its date:
  - is a real calendar date;
  - is not later than today;
  - is not earlier than the latest entry at the base.
- **History is append-only.** Every entry at the base must still be there, unless the rule has a new `Redacted` entry.
- **`approved by <who>`:** the words `approved by`, followed by a word that holds a letter and does not start with `<` or `{`.

### What a machine can tell about a class

`classes.md` asks the owner's approval for some classes. Four of them show in the text, and are checked:

| What changed against the base | The new entry it needs |
|---|---|
| State from `warn` to `block` | `Promoted`, approved |
| State from `block` to `warn`, or strength from MUST to SHOULD | `Amended`, approved |
| The **Debt** count went up | `Re-frozen`, approved |
| A rule became a tombstone, or a tombstone is new | its `Retired` line, approved |

**Left to review:**
- whether a change of wording loosens a rule, which a machine cannot tell;
- whether a variant is looser or stricter;
- edits to an area file's header: level, prefix, owner, scope.

An exception's approval is its marker's `decision=`, which F5 checks.

### The checks

| Id | Fires when | Line |
|---|---|---|
| AMD-01 | A rule present at the base and now, whose compared text changed, with no new History entry. Also a tombstone whose text changed | the heading |
| AMD-02 | An id present at the base, as a rule or a tombstone, that is no block now | 1, in the file where it was; the folder path if that file is gone |
| AMD-03 | An id that was a tombstone at the base and is a rule now | the heading |
| AMD-04 | A new `Amended`, `Promoted`, `Re-frozen` or `Redacted` entry without `approved by <who>`; or a new tombstone whose `Retired` line lacks it | the History or Retired line |
| AMD-05 | A rule that is new against the base, with no `Added YYYY-MM-DD` entry | the History line, or the heading |
| AMD-06 | A change the table above names, with no new entry of the verb it needs | the State, Strength or Debt line |
| AMD-07 | An entry present at the base is gone or rewritten, and there is no new `Redacted` entry | the History line |

**Severity.** Every AMD check protects a contract (ADR 0027), so it is an error whatever the rule's state.

**Without a base,** the seven checks are skipped, and the base line names them.

## Changes by file

| File | Change |
|---|---|
| `plugins/team-os/lib/rules.mjs` | New: `historyEntries(value)` and `blockText(block)` |
| `plugins/team-os/scripts/checks/amendments.mjs` | New: AMD-01 to AMD-07 |
| `plugins/team-os/scripts/validate.mjs` | `base.list(dir)`; each standard parsed at the base; the new checks registered |
| `plugins/team-os/standard/rule-format.md`, `skills/amend-standard/references/classes.md` | `approved by <who>` in `Retired`; the section "What the validator checks" |
| `tests/validator/amendments.test.mjs` | New: the tests below |
| `docs/initiatives/validator/spec.md`, `design.md` | AE19's wording, AE33, AE34, AMD-05 to AMD-07 |
| `plugins/team-os/.claude-plugin/plugin.json` | Version 0.0.24 |
| `CHANGELOG.md`, `STATUS.md`, the initiative's `STATUS.md` | The phase |

## Tests

Each case commits the clean fixture as the base, changes it, and runs with `--base HEAD`. It asserts the exact set of findings, with lines, and then the same case in process without its check.

| Test | Covers | Kind |
|---|---|---|
| A changed rule with no new entry fails AMD-01; with a new `Edited` or `Tightened` entry it passes | AE16 | new |
| No change: whitespace at line ends; CRLF against LF; a rule moved to another area file; a field reordered still counts as a change | AE16 | new |
| A rule moved and edited, with no entry, fails | AE16 | new |
| An exception added, and a debt count lowered, pass with no entry | AE16 | new |
| A new entry dated after today, or before the base's latest entry, or impossible, does not count | AE16 | new |
| A verb inside quoted `Previously:` text, or in mid-sentence, starts no entry | AE16 | new |
| Two rules with the same entry text are counted separately | AE16 | new |
| A tombstone edited fails AMD-01 | AE16 | new |
| A removed rule fails AMD-02; one replaced by its tombstone passes; a removed tombstone fails; a removed area file fails at the folder | AE17 | new |
| A rule renamed: AMD-02 for the old id, AMD-05 for the new one | AE17, AE33 | new |
| A tombstone that comes back as a rule fails AMD-03 | AE18 | new |
| `Amended`, `Promoted`, `Re-frozen` and `Redacted` entries without an approver fail AMD-04, each with its line; with one they pass. `approved by <who>` fails | AE19 | new |
| A new tombstone, from a rule or from nothing, fails AMD-04 without an approver | AE19 | new |
| A new rule without `Added` fails AMD-05, and passes with it | AE33 | new |
| `warn` to `block` without `Promoted`; MUST to SHOULD and `block` to `warn` without `Amended`; a debt count up without `Re-frozen`: each fails AMD-06 | AE34 | new |
| An old entry deleted or reworded fails AMD-07; with a new approved `Redacted` entry it passes | AE34 | new |
| With no base, the seven checks are named as skipped | AE16 | new |
| The real repository passes against `HEAD` | AE1 | extended |

## Risks

| Risk | Mitigation |
|---|---|
| A large editorial pass on many rules means many History entries | That is the contract (ADR 0027). An editorial entry is one short sentence |
| A rule moves between standard folders, for example from a project to the company | It shows as a removal in one folder and an addition in the other. The removal needs a tombstone, which is what the format asks for |
| A base that predates a standard folder | No folder at the base means nothing to compare, so only AMD-05 applies to its rules |

## Independent review of this plan (2026-12-21, read-only)

| Finding | What changed |
|---|---|
| An added exception or a lowered debt count would have demanded a History entry that `classes.md` does not ask for | **Exceptions** and **Debt** are left out of the compared text |
| A loosening written as "Edited", a promotion without "Promoted", and grown debt without "Re-frozen" would pass | AMD-06 checks the four class changes a machine can see |
| History could be rewritten while a junk entry was added | AMD-07: History is append-only, except through an approved `Redacted` entry |
| A quoted `Previously:` or a verb in prose could start an entry | Quoted text is blanked, and an entry starts only at the field's start or after `. `, `; ` or a line break |
| New entries with any past or future date counted | A new entry's date must be real, not after today, and not before the base's latest entry |
| AE19 named a "Retired" History line, which a tombstone does not have; `Redacted` needs the owner too | The approver goes in the `Retired` line; `Redacted` joins AMD-04; the spec's wording is corrected |
| Edited and new tombstones, header edits, variants and exception approvals were undefined | Tombstones are covered; the rest is named as review or F5 |
| Matching, counting scope, the approver token and the removed-file line were ambiguous | Defined above |
