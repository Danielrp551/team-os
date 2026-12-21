# F5 · repo · Done

## Where it runs

- **Branch `validator-f5`, since 2026-12-21:** CI green on Linux (Node 22 and 24) and Windows (Node 22), and the reusable workflow on this repository, [run 50855339218](https://github.com/Danielrp551/team-os/actions/runs/50855339218). 150 tests on each runner.
- **Through pre-commit,** pinned to `060940c`, on a throwaway copy of the fixture: it installed Node 24.16.0 and ran, and failed on a seeded mistake.
- **On `main`, since 2026-12-21:** merged with the maintainer's approval of the merge and of ADR 0029 («okey apruebo,procede»).
- **Roll back:** revert the merge. The validator goes back to F4, the plugin to 0.0.25, and the root `package.json`, `.pre-commit-hooks.yaml` and reusable workflow disappear.

## What changed in behavior

- **An adopted repository is checked,** detected by the team-os block in its root `AGENTS.md`:
  - **REP-01 and REP-02:** the block, line by line, each by the rule it declares. Verification policy and Configuration module are required only where the repository has code.
  - **REP-03:** `CLAUDE.md` starts with `@AGENTS.md`.
  - **REP-04 and REP-05:** `.claude/settings.json` sets `language` and holds every deny rule that `adoption.json` lists.
  - **REP-06:** `REVIEW.md` exists.
  - **REP-07:** `.gitignore` covers the personal files. git is asked without the person's own excludes, which protect nobody else.
  - **REP-08:** a managed file that drifted is a warning.
  - **REP-09:** `adoption.json` and its deny list exist.
- **Exception markers (EXC-01 to EXC-05)** carry reason, decision and date, name a known rule, agree with the project rule's list, and have not expired. Markers of core and company rules are checked on their own (ADR 0029, accepted).
- **Debt files (DEBT-01 to DEBT-03)** do not grow against the base, do not hold expired entries, and agree with their project rule's count.
- **The project standard the block declares** joins the standard and amendment checks, and its prefix is compared with the company's.
- **Company repositories run the validator:**
  - through pre-commit: the root `package.json` and `.pre-commit-hooks.yaml`;
  - through the reusable workflow `.github/workflows/team-os-validate.yml`.

  Both are pinned to the commit in `core.lock`, and `adopt-repo`'s `repo-files.md` shows them.

## What remains

- Monorepos with team-os blocks in subfolders: only the root is read.
- A person's `.git/info/exclude` still counts for REP-07 on their laptop. CI, on a fresh clone, has none. *Fixed 2026-12-21 in 0.0.29, under TO-TST-10.*
- The TO-DCL, TO-SEC-2 and TO-TST rules that name the validator still say "to build": they are amended next, through `amend-standard`.
