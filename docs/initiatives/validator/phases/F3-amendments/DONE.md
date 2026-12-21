# F3 · amendments · Done

## Where it runs

- **Branch `validator-f3`, since 2026-12-21:** CI green on Linux (Node 22 and 24) and Windows (Node 22), [run 50844576076](https://github.com/Danielrp551/team-os/actions/runs/50844576076). 113 tests on each runner: about 10 seconds on Linux and 83 on Windows.
- **On `main`, since 2026-12-21:** merged as a fast-forward to `37ea77c` with the maintainer's approval («okey apruebo,procede»). The push ran the AMD checks against `c6a2644` and passed ([run 50845192024](https://github.com/Danielrp551/team-os/actions/runs/50845192024)).
- **Roll back:** revert the merge. The validator goes back to F2, and the plugin to 0.0.23.

## What changed in behavior

- **Against a base,** each standard folder is compared rule by rule:
  - **AMD-01:** a changed rule needs a new dated History entry.
  - **AMD-02:** a rule or a tombstone never disappears.
  - **AMD-03:** a retired id never comes back.
  - **AMD-04:** owner entries and new tombstones name who approved.
  - **AMD-05:** a new rule has an `Added` entry.
  - **AMD-06:** promotions, demotions, a MUST that becomes a SHOULD, and debt that grows need their own entry.
  - **AMD-07:** History only grows, except through an approved `Redacted` entry.
- **What changes without an entry:**
  - exceptions and debt counts, which have their own records;
  - trailing whitespace, line endings, and moving a rule to another area file.
- **A tombstone's `Retired` line names who approved,** in `rule-format.md` and in `amend-standard`'s classes.
- **The spec** gained AE33 and AE34, and AE19's wording follows the tombstone format.

## What remains

- **Left to review,** because a machine cannot tell:
  - whether a change of wording loosens a rule;
  - whether a variant is looser;
  - edits to an area file's header.
- **Exceptions' approvals** are their markers' `decision=`, in F5.
- **Speed.** The validator against a base reads each area file at the base with one `git show`: about 1 to 2.5 seconds on Windows for this repository. One `git cat-file --batch` would make it faster if it ever matters.
- **The amendment tests take about 2.5 minutes on Windows,** most of it in git calls.
