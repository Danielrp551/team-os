# F4 · instance · Done

## Where it runs

- **Branch `validator-f4`, since 2026-12-21:** CI green on Linux (Node 22 and 24) and Windows (Node 22), [run 50848779592](https://github.com/Danielrp551/team-os/actions/runs/50848779592). 127 tests on each runner: 9 to 14 seconds on Linux and 93 on Windows.
- **On `main`, since 2026-12-21:** merged as a fast-forward to `09b9d7e` with the maintainer's approval («okey apruebo»). The push ran the validator against `37ea77c` and passed ([run 50849628719](https://github.com/Danielrp551/team-os/actions/runs/50849628719)).
- **Roll back:** revert the merge. The validator goes back to F3, and the plugin to 0.0.24.

## What changed in behavior

- **A company instance is checked,** detected by `core.lock` or by a marketplace that pins the core:
  - **INS-00:** the declarations file exists.
  - **INS-01:** each declaration the core requires has its section. A missing one warns or blocks by its own TO-DCL rule.
  - **INS-02:** no `{{placeholder}}` is left outside code and comments; each section has the template's fields, filled; no section is repeated or unknown.
  - **INS-03:** `core.lock` has its keys and a full 40-character `sha`, and agrees with the marketplace's pinned `team-os` on `sha`, repository and path.
  - **INS-04:** no plugin or marketplace entry depends on `team-os` with a version.
  - **INS-05:** the declared incident runbook exists inside the instance, is a file, and is filled.
- **A declarations file is no longer read as an area of rules,** and a standard folder that holds one is not empty. Before this, every new instance would have failed STD-01 and STD-13.
- **A finding can take the state of the rule it names.**
- **The instance template** says the runbook path is from the instance root.

## What remains

- The TO-DCL rules still say "to build". They are amended through `amend-standard` once F5 builds the rest of their guards, so each rule changes once.
- Not checked:
  - dependency names that the marketplace does not list;
  - cross-marketplace dependencies, which `claude plugin validate` and `create-instance`'s install test cover;
  - whether a declared value is right.
