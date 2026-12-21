# Every team-os check runs by itself, in CI and before each commit

> Opened 2026-12-21 by the maintainer, because 39 rules wait for a guard and nothing checks the standard, the plugin, an instance or an adopted repository automatically.
> Size: 2 · Appetite: at most two working sessions · Working copy: the main clone, branch `main`.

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
- **Decided so far.** D-1: the frame, size 2, and an appetite of at most two working sessions, with F6 only if it fits ([§4](#4-decisions)).
- **What comes next.** The maintainer decides the design (human checkpoint 2): the approach, where severity comes from, the debt ratchet, and how a company repository runs the validator.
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

## §4. Decisions

| ID | Date | Decision | Approved by | State |
|---|---|---|---|---|
| D-1 | 2026-12-21 | **The frame, size 2, and an appetite of at most two working sessions.** Six phases: the standard, the plugin, amendments, the instance, an adopted repository, and work artifacts if the appetite allows. If F1 alone takes more than half a session, stop and re-plan. The hooks and the export script are separate | the maintainer: «okey apruebo» | settled |

## §5. Log

| Date | What happened | Link |
|---|---|---|
| 2026-12-21 | The initiative folder lives in `docs/initiatives/`, because this repository has no team-os block to say where initiatives go | this file |
| 2026-12-21 | A fresh reader reviewed the first spec ([`review-code`](../../../plugins/team-os/skills/review-code/SKILL.md), mode D). It found no invocation contract, a gap between `classes.md` and AE14, a hash check that contradicted `adopt-repo`, company facts an adopted repository cannot reach without network, and non-functional requirements that could not be measured. The spec was rewritten: 32 criteria, check ids, an invocation section, and measurable requirements | [`spec.md`](spec.md) |
| 2026-12-21 | Research answered the six questions ([`research.md`](research.md)). It added two checks (the name format and the 1,024-character description), the root `package.json` that pre-commit requires, Node 22 as the minimum, and a cap of 10 annotations per step | [`research.md`](research.md) |
