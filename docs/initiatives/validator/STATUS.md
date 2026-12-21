# Every team-os check runs by itself, in CI and before each commit

> Opened 2026-12-21 by the maintainer, because 39 rules wait for a guard and nothing checks the standard, the plugin, an instance or an adopted repository automatically.
> Size: 2 · Appetite: at most two working sessions · Working copy: the main clone, one branch per phase.
> **Closed 2026-12-21. Verdict: scale, accepted by the maintainer.** F1 to F5 run on `main`; F6 is a follow-up.

## §0. What you need to know

- **The request.** «Okey vamos con eso» (the maintainer, 2026-12-21), answering the proposal to build the validator first, before the hooks, because they share its reader. The runtime is settled: [ADR 0028](../../decisions/0028-write-hooks-as-a-mod-and-the-validator-in-node-with-one-shared-reader.md).
- **The problem.** Today only three things are checked by a machine: credentials (gitleaks), the two manifests, and Claude Code's own plugin validation. The checker of the standard's format runs only on the maintainer's laptop, outside the repository. Nothing checks a company instance or an adopted repository. So a rule without its fields, a plugin change without a version bump, or a standard edited with no record pass unnoticed.
- **Who it is for.**
  - The maintainer of the core.
  - The owner of each company instance.
  - Every team that adopts team-os in a repository.
- **The success criterion** (written before measuring):
  1. On this repository's current tree, the validator reports **0 problems**.
  2. On a set of seeded mistakes, **one per check**, it reports **every one**, each with its file, line and rule id.
  3. It runs in CI and in pre-commit, and takes **under 10 seconds** on this repository.
  4. Each rule whose guard is the validator changes its `Enforced by` from "to build" to the guard, through `amend-standard`.

  Measured by the validator's own tests, which hold the seeded mistakes and run in CI.
- **Out of scope.**
  - The hooks: a separate initiative that reuses the reader.
  - The skills export script for Codex and OpenCode.
- **Decided so far** ([§4](#4-decisions)):
  - D-1: the frame, size 2, and at most two working sessions, with F6 only if it fits.
  - D-2: a pure reader, one module of checks per scope, one runner.
  - D-3: a finding takes the state of the rule it enforces; a finding on a team-os contract always fails.
  - D-4: every debt file is checked for growth, expiry and count, without running external guards.
  - D-5: company repositories run the validator through pre-commit and a reusable workflow, pinned to the commit in `core.lock`.
- **Where it is.** F1 runs on `main` since 2026-12-21. Roll back by reverting `18cf658` and `31d7b9f`. F2 runs on `main` since 2026-12-21; roll back by reverting `7872804` and `c6a2644`. F3 runs on `main` since 2026-12-21; roll back by reverting `6a5631a` and `37ea77c`. F1 to F5 run on `main` since 2026-12-21; each phase rolls back by reverting its commits, named in its DONE.md.
- **The verdict, against the success criterion (measured 2026-12-21):**
  1. **0 problems on this repository:** met. CI on `main` reports 0 errors and 0 warnings.
  2. **Every seeded mistake caught under its id:** met. 55 checks (16 STD, 9 PLG, 7 AMD, 6 INS, 9 REP, 5 EXC, 3 DEBT); each has at least one seeded test that names it and is seen to fail without the check; 150 tests in all.
  3. **CI and pre-commit, under 10 seconds:** met. 38 ms to 2.5 seconds per run; pre-commit proven on a throwaway repository, and the reusable workflow on this one.
  4. **Rules name their guard:** met for 11 of 13. TO-DCL-1 to TO-DCL-10 and TO-SEC-2 were amended with `amend-standard` (the maintainer: «confirmo, procede»). TO-TST-1 and TO-TST-6 wait for F6.

  **Scale:** use it. The next work is the hooks, which reuse the reader, and the first company instance, which will run the validator for real.
- **What comes next.** Nothing in this initiative. The maintainer accepted the verdict on 2026-12-21 (human checkpoint 4): «okey proced,siguelasr recomnedaicoens de siempre». F6 is a follow-up in the core's STATUS. The lesson goes to `amend-standard` as a new rule in `warn`.
- **Rules that govern this work.**
  - English for code and documents ([ADR 0009](../../decisions/0009-write-agent-facing-content-in-english.md)).
  - Code lives inside `plugins/team-os/`, so it reaches every laptop ([ADR 0011](../../decisions/0011-ship-everything-the-agent-needs-inside-the-plugin.md)).
  - Every plugin change bumps the version ([ADR 0012](../../decisions/0012-distribute-through-a-company-marketplace.md)).
  - TST-1 to TST-9: each check has a test that fails without it.

## §1. Measured diagnosis (2026-12-21)

| Fact | Figure | How it was measured |
|---|---|---|
| Rules in the core standard | 87 | the current checker, run on `plugins/team-os/standard/` |
| Rules whose guard is still "to build" | 39 | `grep -c "Enforced by:.*to build"` over `plugins/team-os/standard/*.md` |
| Rules that name the validator as their guard | 13 | `grep "Enforced by:.*validator"` over the same files: ten in DCL, one in SEC, two in TST |
| Checks a machine runs on this repository today | 3 | `.github/workflows/validate.yml` (manifests, gitleaks) and `.pre-commit-config.yaml`; `claude plugin validate` runs by hand |
| Size of the format checker used on every commit | 24 lines | `wc -l`, in the maintainer's scratchpad, outside the repository |

## §2. What already exists

**The checker used on every commit** (24 lines of Node, in the maintainer's scratchpad, not versioned). It:
- walks every `.md` file, and checks relative links, their anchors, and absolute links to this repository on GitHub;
- in `plugins/team-os/standard/`, splits each file into `### ` blocks and checks: the eight required fields, unique ids, no lowercase must/should/shall outside bold, code and quotes, a readable strength and state, no SHOULD in `block`, and no MUST enforced by `none`;
- exits 1 on any problem. It was mutation-tested by hand.

It does not check `Varies`, tombstones, prefixes, the header sentence, exceptions, debt, the index, or anything outside the core standard.

**The contracts the validator reads**, all written and accepted:

| Contract | Where it is defined | What the validator checks there |
|---|---|---|
| Rule blocks, ids, strength and state, enforcers, debt, exceptions, variants, the index | [`standard/rule-format.md`](../../../plugins/team-os/standard/rule-format.md), whose last section lists the checks still to build | The standard, at every level |
| Amendment classes and their history lines | [`amend-standard/references/classes.md`](../../../plugins/team-os/skills/amend-standard/references/classes.md) and [`records.md`](../../../plugins/team-os/skills/amend-standard/references/records.md) | That each change to a rule carries its line, and that binding classes name who approved |
| The ten declarations | [`standard/declarations.md`](../../../plugins/team-os/standard/declarations.md) and the [instance template](../../../plugins/team-os/templates/instance/declarations.md) | The instance |
| The team-os block of `AGENTS.md`, between `<!-- team-os:begin -->` and `<!-- team-os:end -->` | The [block template](../../../plugins/team-os/templates/repo/agents-block.md) | Each adopted repository |
| `core.lock`, one field per line | [`create-instance/references/instance-layout.md`](../../../plugins/team-os/skills/create-instance/references/instance-layout.md) | That its `sha` matches the marketplace |
| `.team-os/adoption.json`, the managed files and their hashes | [`adopt-repo/references/repo-files.md`](../../../plugins/team-os/skills/adopt-repo/references/repo-files.md) | Each adopted repository |
| Skills: `name` matches the folder, open-standard fields plus `when_to_use`, body under 500 lines, description under 1,536 characters | [`AGENTS.md`](../../../AGENTS.md) and [ADR 0005](../../decisions/0005-make-agents-md-the-single-instruction-file.md) | The plugin |

**What already runs by machine on this repository:**
- `.github/workflows/validate.yml`: the two manifests parse and agree, and gitleaks scans the history.
- `.pre-commit-config.yaml`: gitleaks and six generic hooks.
- `claude plugin validate`, run by hand before each commit.

**Past decisions that bind the design:** [ADR 0011](../../decisions/0011-ship-everything-the-agent-needs-inside-the-plugin.md) (code inside the plugin), [ADR 0021](../../decisions/0021-write-each-rule-as-a-block-with-strength-state-and-a-ratchet.md) (the rule format), [ADR 0027](../../decisions/0027-amend-the-standard-through-one-classified-recorded-flow.md) (CI turns red without a history line), [ADR 0028](../../decisions/0028-write-hooks-as-a-mod-and-the-validator-in-node-with-one-shared-reader.md) (Node, no dependencies, one pure reader shared with the mod).

**Questions for research:**
1. What a hook repository needs for pre-commit `language: node`, and whether a script with no npm dependencies, inside a subfolder, can be its entry.
2. How a private repository in a GitHub Free organization runs a check from a public repository: a reusable workflow or an action, pinned by sha.
3. The de facto convention for a checker's exit codes and output, and GitHub's annotation format and limits.
4. How existing tools detect "changed without a version bump", and how they get the base of the comparison in CI and in pre-commit.
5. What `claude plugin validate` already checks, so the validator does not repeat it.
6. Whether `node:test` is stable on Node LTS, and which YAML subset skill frontmatter really uses.

## §3. Phases

| Phase | What | Visible result | State |
|---|---|---|---|
| F1 | The standard: the reader, the runner, the STD checks, `index.json`, and this repository's CI and pre-commit | CI says "87 rules, 0 errors" on Linux and Windows, and a seeded mistake turns it red under its check id | on `main` since 2026-12-21 ([DONE](phases/F1-standard/DONE.md)) |
| F2 | The plugin: version bump and skill checks | A change to a skill without a version bump turns CI red | on `main` since 2026-12-21 ([DONE](phases/F2-plugin/DONE.md)) |
| F3 | Amendments: history lines, removed rules, reused ids, approvers | A changed rule without a history line turns CI red | on `main` since 2026-12-21 ([DONE](phases/F3-amendments/DONE.md)) |
| F4 | A company instance: declarations, `core.lock`, the runbook | The checks pass on a clean "Acme" instance and catch each seeded mistake | on `main` since 2026-12-21 ([DONE](phases/F4-instance/DONE.md)) |
| F5 | An adopted repository: the block, the files, exceptions, debt, and the pre-commit hook and reusable workflow | The checks run in an "Acme" repository through both entry points | on `main` since 2026-12-21 ([DONE](phases/F5-repo/DONE.md)) |
| F6 | Work artifacts, if the appetite allows | Detailed when planned | not started |

## §4. Decisions

| ID | Date | Decision | Approved by | State |
|---|---|---|---|---|
| D-1 | 2026-12-21 | **The frame, size 2, and an appetite of at most two working sessions.** Six phases: the standard, the plugin, amendments, the instance, an adopted repository, and work artifacts if the appetite allows. If F1 alone takes more than half a session, stop and re-plan. The hooks and the export script are separate | the maintainer: «okey apruebo» | settled |
| D-2 | 2026-12-21 | **Three layers: a pure reader shared with the mod, one module of checks per scope, and one runner.** Each check has a stable id. Discarded: growing today's checker in one file, which the mod could not reuse; and one file per check, about forty files before anything shows | the maintainer: «okey apruebo,procede» | settled |
| D-3 | 2026-12-21 | **A finding takes the state of the rule it enforces, and a finding on a team-os contract always fails.** Rule states come from the `index.json` shipped with the pinned core. Discarded: failing on everything from day one, which would make people skip the hook | the maintainer: «okey apruebo,procede» | settled |
| D-4 | 2026-12-21 | **Every debt file is checked for growth against the base, expired entries, and a count that matches the rule; the stale-entry side only for the validator's own checks.** Discarded: running external guards and parsing their output, another project | the maintainer: «okey apruebo,procede» | settled |
| D-5 | 2026-12-21 | **pre-commit through a root `package.json` and `.pre-commit-hooks.yaml` with an exact Node version, and CI through a reusable workflow, both pinned to the commit in `core.lock`.** `adoption.json` carries the company's prefix and `deny` rules, and a `Retired` history line names who approved. Discarded: a composite action, which leaves each repository to set up its own checkout and Node | the maintainer: «okey apruebo,procede» | settled |

## §5. Log

| Date | What happened | Link |
|---|---|---|
| 2026-12-21 | The initiative folder lives in `docs/initiatives/`, because this repository has no team-os block to say where initiatives go | this file |
| 2026-12-21 | A fresh reader reviewed the first spec ([`review-code`](../../../plugins/team-os/skills/review-code/SKILL.md), mode D). It found no invocation contract, a gap between `classes.md` and AE14, a hash check that contradicted `adopt-repo`, company facts an adopted repository cannot reach without network, and non-functional requirements that could not be measured. The spec was rewritten: 32 criteria, check ids, an invocation section, and measurable requirements | [`spec.md`](spec.md) |
| 2026-12-21 | Research answered the six questions ([`research.md`](research.md)). It added two checks (the name format and the 1,024-character description), the root `package.json` that pre-commit requires, Node 22 as the minimum, and a cap of 10 annotations per step | [`research.md`](research.md) |
| 2026-12-21 | A fresh reader reviewed the F1 plan. It found weak assertions, a stale index that would hide over-firing checks, an undefined index schema and check context, and imprecise check definitions. The plan was rewritten before any code | [F1 PLAN](phases/F1-standard/PLAN.md) |
| 2026-12-21 | The first test run failed 3 of 36 seeded cases: STD-12 found the collision but its message did not name TO-DCL-1, as AE2 asks. Fixed; 51 of 51 pass | [F1 VERIFICATION](phases/F1-standard/VERIFICATION.md) |
| 2026-12-21 | The tree writes `guard: <name>` while `rule-format.md` documented `guard <name>`. The document was aligned with the rules, and the validator accepts only the colon form | `plugins/team-os/standard/rule-format.md` |
| 2026-12-21 | A fresh reader reviewed the F2 plan. In CI, a base that could not be resolved was a silent skip; pre-commit against `HEAD` misfired on `--amend`; a two-dot diff counted `main`'s newer commits. The base was redesigned: always a merge base, against what was pushed in pre-commit, and an exit 2 in CI when the event's base is missing | [F2 PLAN](phases/F2-plugin/PLAN.md) |
| 2026-12-21 | AE4's example, "a plugin with no skills", would flag the role bundles of every instance. The empty plugin scan became a marketplace with no local plugin | [spec](spec.md) |
| 2026-12-21 | The first F2 test run failed 2 cases: a test that wrote a folder differing only in case, which Windows merges with the existing one; and an F1 test that simulated GitHub Actions without an event file, which the validator now requires. Both were test fixes | [F2 VERIFICATION](phases/F2-plugin/VERIFICATION.md) |
| 2026-12-21 | A fresh reader reviewed the F3 plan. Adding an exception or lowering debt would have demanded History entries that `classes.md` does not ask for; a loosening written as "Edited", a promotion without "Promoted", and rewritten History would have passed. Exceptions and Debt left the compared text; AMD-06 and AMD-07 and the criteria AE33 and AE34 were added | [F3 PLAN](phases/F3-amendments/PLAN.md) |
| 2026-12-21 | In F1, F2 and F3 the code of each phase was written before its tests, not test first as `build-system` asks. Each seeded test is seen to fail without its check, in process, which is the mutation evidence TO-TST-2 asks for. From F4 on, tests come first | [F3 VERIFICATION](phases/F3-amendments/VERIFICATION.md) |
| 2026-12-21 | Planning F4 found that the instance template's declarations file has a `Level:` line, so F1 would read it as an area and every new instance would fail STD-01 and STD-13. The fixture confirmed it before any code. A declarations file is now told apart from an area | [F4 PLAN](phases/F4-instance/PLAN.md) |
| 2026-12-21 | A fresh reader reviewed the F4 plan: `{{` in real commands, TO-DCL-9's condition, an instance with only declarations, placeholders in the header, deleted fields, short or placeholder shas and a missing `core.lock` were all mishandled. Each got a definition and a test | [F4 PLAN](phases/F4-instance/PLAN.md) |
| 2026-12-21 | F4 was built tests first: 14 of 14 failed before the checks existed, then passed. One failure after the code was the test's own: the fixture's README linked to the file the test deleted. Its VERIFICATION.md was written after the code, by mistake; the tests had fixed the bar | [F4 VERIFICATION](phases/F4-instance/VERIFICATION.md) |
| 2026-12-21 | A fresh reader reviewed the F5 plan: literal `.gitignore` lines, an empty `company.deny`, `${{ }}` as a placeholder, vendored code, debt for unknown ids, and the rule-format gap for exceptions to higher rules. Each got a definition and a test; the last became ADR 0029, proposed | [F5 PLAN](phases/F5-repo/PLAN.md) |
| 2026-12-21 | F5 was built tests first, with VERIFICATION.md before any code: 19 of 23 tests failed before the checks existed. After the code, one failure was a real false negative: the maintainer's global git excludes ignore `.claude/settings.local.json`, so `git check-ignore` hid a missing `.gitignore` line. REP-07 now asks git without the person's excludes | [F5 VERIFICATION](phases/F5-repo/VERIFICATION.md) |
| 2026-12-21 | Eleven rules amended to name the validator as their guard, through `amend-standard`: editorial class, each with its History entry, accepted by AMD on the push to `main`. The maintainer confirmed the text: «confirmo, procede» | [CHANGELOG 0.0.27](../../../CHANGELOG.md) |
| 2026-12-21 | Closed. Spec updated: AE31 and AE32 are not built. The wrong belief this work corrected most clearly: that a check on a laptop sees what CI sees. A person's global git excludes hid a missing `.gitignore` line. The lesson is proposed to the maintainer as a warn-only rule | [spec](spec.md) |
| 2026-12-21 | The maintainer accepted the verdict "scale" (human checkpoint 4): «okey proced,siguelasr recomnedaicoens de siempre». The lesson is proposed as a new rule in `warn`, through `amend-standard`. |
| 2026-12-21 | After the close: TO-TST-10 added, and REP-07 fixed to follow it. A clone's `info/exclude`, a person's git template and case-insensitive matching no longer count. Four mutations, each seen to fail its test. |
