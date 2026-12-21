# 0024. Build each company instance from an inventory, with role bundles and a pinned public core

- **Status:** accepted
- **Date:** 2026-12-21
- **Decider:** Daniel Rivas Pareja

## Context

[ADR 0011](0011-ship-everything-the-agent-needs-inside-the-plugin.md) and [ADR 0012](0012-distribute-through-a-company-marketplace.md) set how an instance reaches people: a private marketplace lists the core, and the company plugin depends on it. [ADR 0022](0022-keep-each-companys-toolbox-and-patterns-in-its-instance.md) and [ADR 0023](0023-declare-choices-in-the-instance-and-in-each-repositorys-team-os-block.md) put the toolbox and the declarations in the instance. This record decides how an instance is built and kept current.

ADR 0012 left one question open: while the core is private, no company can receive it. The options were to publish the core, or to ship a temporary copy inside the instance.

**What the research found** ([research](../research/2026-12-21-company-instance-prior-art.md)):
- A `git-subdir` source pins the core by `sha` (Claude Code documentation).
- In a test run on Claude Code 2.1.353, a dependency on `team-os` with a version range installed the commit of a release tag instead of the pinned `sha`. Without tags, it failed.
- A plugin that holds only `dependencies` is a bundle for a team (`plugins/dependencies`).
- Copier and cruft keep a generated project current by recording the template's commit, and checking for newer releases in CI.
- The company brain's instance copies its engine's plugin, and its README asks people to update by hand.
- empresa-os's `empresa-nueva` interviews first, writes no placeholders, and creates no repository without asking.

## Decision

1. **The methodology is the skill `create-instance`,** in five phases:
   - understand (inventory, interview);
   - research;
   - propose and build;
   - verify (isolated install test, pilot);
   - deliver and keep current.

   It has three human checkpoints:
   - after the inventory;
   - after the instance is assembled locally;
   - before the rollout.
2. **Read before asking.** The interview covers only what the inventory cannot answer.
3. **No placeholders in what is delivered.** Unknowns become dated open questions in the instance's `STATUS.md`.
4. **The owner approves each declaration, one at a time.**
5. **The core stays public and is referenced, never copied.** The instance pins it with `git-subdir` and `sha`, and depends on it without a version range. This settles ADR 0012's open question: the core is public from the start, and is updated as it improves.
6. **Bundles by role, plus a bundle with everything.**
   - The company plugin holds what everyone needs.
   - Each role bundle depends on it and on that role's tools.
   - `bundles/all` depends on every role bundle.
   - People who work across roles install `all`. A person who only analyzes data installs only the data bundle.
7. **`core.lock` records the pinned core.** CI checks that it matches the marketplace, and warns when the core has a newer release. An update is a pull request that changes only the pin, after reading the core's changelog.
8. **A pilot with one person and one repository comes before the rollout.**
9. **Ask before every outward action:**
   - `git init`;
   - creating the repository;
   - pushing;
   - inviting;
   - touching anyone's machine.

## Alternatives considered

### A temporary copy of the core inside the instance, until it is public
Why not: the maintainer chose to keep the core public from the start. A copy drifts, as the brain's copied plugin shows.

### A dependency on the core with a version range
Why not: the test run showed it overrides the `sha` pin, and fails without release tags.

### One bundle with every tool for everyone
Why not: every skill description loads in every session, so people who do one kind of work would carry everyone's tools. `bundles/all` remains for those who want it.

### Generating the instance with a template tool (Copier, cruft)
Why not now: they keep files in sync, but know nothing of plugin marketplaces. Their idea, a recorded commit with an update check, is taken as `core.lock`.

## Consequences

- **Good:**
  - Each instance starts from what the company really has.
  - People install one bundle that fits their work.
  - The core moves forward through reviewed pull requests, with no copy to drift.
- **Bad:**
  - The core must be public before any company can receive it. Before that, the accepted records and the git history need a review for data that must not be public, as STATUS records.
  - An update to the core needs a person to read its changelog and open the pull request.
- **Ties us to:** the `core.lock` fields, the bundle naming `<company>-<role>` and `<company>-all`, and a dependency on `team-os` without a version range.

## How we will know it was wrong

The pilot cannot install from the marketplace, or instances fall more than one release behind the core, or people install `all` by default and sessions lose skill descriptions.

---

Redacted on 2026-12-21 under [ADR 0025](0025-redact-accepted-records-that-hold-data-that-must-not-be-public.md): wording changed to remove data that must not be public. The decision is unchanged.
