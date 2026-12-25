---
name: create-instance
description: Build a company's private team-os instance, from what the company already has to a tested rollout. The work covers an inventory, the company's declarations approved one at a time, its toolbox in bundles by role, its standard and incident runbook, a marketplace that pins the public core, a pilot with one person, and a check that keeps the instance current with the core. Use when a company adopts team-os, or when an existing instance needs to be rebuilt.
when_to_use: >-
  Trigger phrases: "arma la instancia de la empresa", "configura team-os para la empresa",
  "crea la instancia de team-os", "monta team-os en la empresa", "prepara el marketplace de la empresa",
  "create a company instance", "set up team-os for our company", "build the company marketplace".
license: MIT
---

# Create a company instance

> Paths that start with `${CLAUDE_PLUGIN_ROOT}` are in this skill's plugin. If that name reached you as it is, it means the folder two levels above the one that holds this file.

An instance is a private repository, `<company>-team-os`, that adds the company's own layer on top of the public team-os core. It holds:
- a marketplace that pins the core;
- the company plugin, with its standard, declarations, runbook and patterns;
- bundles that give each role its tools.

People install one bundle, once, and receive everything through dependencies.

Five rules hold throughout:

1. **Read before you ask.** Inventory what the company already has. Ask only what cannot be read.
2. **No placeholders in what you deliver.** An instance full of `{{...}}` looks like it exists and does not. What is unknown becomes an open question, with its date, in the instance's `STATUS.md`.
3. **The owner approves each declaration, one at a time,** presented as `${CLAUDE_PLUGIN_ROOT}/skills/build-system/references/decisions.md` describes.
4. **Company data never leaves the instance.** Nothing about the company goes into the public core. A security finding goes only to the private inventory, or straight to the owner.
5. **Ask before every outward action:**
   - `git init`;
   - creating the repository in the company's organization;
   - pushing;
   - inviting people;
   - changing anyone's machine.

Talk to the person in their language. The instance's documents follow the language the company declares. The steps follow the shared working method in `${CLAUDE_PLUGIN_ROOT}/standard/working-method.md`.

## What you build

The layout, the manifests and the bundles are in [`references/instance-layout.md`](references/instance-layout.md). In short:

```
<company>-team-os/
├── .claude-plugin/marketplace.json   the core by git-subdir + sha, the company plugin, the bundles
├── plugin/                           the company plugin: depends on team-os and the common tools
│   ├── standard/                     company rules and declarations.md
│   ├── runbook/incident-runbook.md
│   ├── patterns/                     code patterns with a reference example
│   └── skills/                       only processes the company has already run
├── bundles/<role>/                   plugins that hold only dependencies, one per role
├── bundles/all/                      depends on every role bundle
├── core.lock                         the core's repository, sha, version and date
├── docs/inventory.md                 what the inventory found (private)
├── docs/decisions/0001-adopt-team-os.md
├── STATUS.md · README.md
└── .github/workflows/validate.yml
```

## Steps

### Phase 1. Understand

**1. Inventory, read-only.** Follow [`references/inventory.md`](references/inventory.md). It covers:
- the repositories and their `AGENTS.md` and `CLAUDE.md`;
- existing standards and decision records;
- the plugins and MCP servers people already use;
- the deploy platforms;
- where tickets and incidents live;
- who does what.

Write the findings to `docs/inventory.md`, with the source and date of each.

*Done when:* every declaration of the core's DCL area (`${CLAUDE_PLUGIN_ROOT}/standard/declarations.md`) is either answered from the inventory, with its source, or listed as a gap.

**2. Interview, only the gaps.** Ask one question at a time, and stop when you have enough, not when the list ends. Typical gaps:
- the owner of the standard;
- the prefixes;
- the languages;
- who knows each sensitive area;
- what data each LLM provider may receive.

*Done when:* each gap is answered, or recorded as an open question with its date.

**⏸ Checkpoint 1.** The owner reviews the inventory and the list of gaps. Nothing is built before this.

### Phase 2. Research, with judgment

**3. Research.** Apply the research criterion of the working method. It usually covers two things:
- **Domain sources.** For a payments company, payment standards and similar systems. For a health company, clinical systems and their rules.
- **Candidate tools for the toolbox.** For each one, check its license, whether it is maintained, its marketplace, and what it adds to every session's skill list.

*Done when:* each candidate is adopted, adapted or discarded, with its source.

### Phase 3. Propose and build

**4. The declarations.** Propose them one block at a time, from `${CLAUDE_PLUGIN_ROOT}/templates/instance/declarations.md`. Each block the owner approves goes in, with the date and the approval. A block still waiting stays out, as an open question.

**5. The toolbox and its bundles.** Follow [`references/instance-layout.md`](references/instance-layout.md):
- what everyone needs goes in the company plugin;
- what one role needs goes in that role's bundle;
- `bundles/all` depends on every role bundle, for those who work across roles;
- a person who only analyzes data installs only the data bundle.

Count the skill descriptions each bundle adds. A bundle that pushes the skill list past its budget is split, or trimmed.

**6. The company standard.** Start from what the company already enforces:
- **Existing rules keep their ids** as company or project rules, in the core's rule format (`${CLAUDE_PLUGIN_ROOT}/standard/rule-format.md`).
- **Every rule starts in `warn`.**
- **A new rule needs dated evidence.**
- **Do not invent rules or skills** for processes nobody has run yet: they come out wrong. They are added when the process has run at least once.

**7. The incident runbook.** Fill it from `${CLAUDE_PLUGIN_ROOT}/templates/instance/incident-runbook.md` with the real systems. Check each containment lever's command read-only, never by running it.

**8. Assemble the repository locally.** Write the manifests, `core.lock`, `README.md`, `STATUS.md`, the first decision record, and the CI workflow. **Ask before `git init`,** and again before creating the repository in the organization.

*Done when:* the instance is complete locally, with no `{{...}}` left, and every open question is in `STATUS.md`.

**⏸ Checkpoint 2.** The owner reviews the whole instance locally.

### Phase 4. Verify

**9. Validate and test the install in isolation.** Follow [`references/keeping-current.md`](references/keeping-current.md), section "Test before rollout":
- `claude plugin validate` on the marketplace;
- an install into an isolated configuration directory (`CLAUDE_CONFIG_DIR`) from the local marketplace;
- `claude plugin list` shows the core, the company plugin and the bundle's tools, at the pinned `sha`;
- a short session lists the skills.

**10. Pilot.** One person installs their bundle, following [`references/onboarding.md`](references/onboarding.md), and adopts one repository with `adopt-repo`. Record what failed and fix it in the instance.

*Done when:* the pilot person works a real task with the instance, and what failed is fixed.

**⏸ Checkpoint 3.** The owner approves the rollout to everyone.

### Phase 5. Deliver and keep current

**11. Roll out.** Each person follows [`references/onboarding.md`](references/onboarding.md). Then each repository goes through `adopt-repo`.

**12. Keep current with the core.** Follow [`references/keeping-current.md`](references/keeping-current.md):
- `core.lock` records what is pinned;
- a CI check warns when the core has a newer release;
- an update is a pull request that changes only the `sha` and `core.lock`, made after reading the core's changelog for breaking changes;
- the company plugin's version goes up with every change, or nobody receives it.

## Known traps

| Trap | What to do |
|---|---|
| A version range on the dependency on `team-os` installs the commit of a release tag, not the `sha` the marketplace pins. Without tags, the install fails | Declare the dependency without a version. The `sha` is the pin |
| The `sha` changes, but the core's `version` did not, so nobody receives the update | The core bumps its version with every change. The update check reads both |
| A dependency from another marketplace is not installed, and the plugin does not load | List the tool in the instance's own marketplace, pinned by `sha`. Otherwise allow its marketplace in `allowCrossMarketplaceDependenciesOn` |
| Background updates of a private repository fail silently | Every person runs `gh auth login` and `gh auth setup-git`. A `GITHUB_TOKEN` alone does not authenticate |
| An `enabledPlugins` entry in a repository installs nothing, and an untrusted folder ignores it without a message | Each person installs their bundle once, at user scope |
| The instance falls behind the core | `core.lock` and the CI update check |
| A copy of the core inside the instance drifts from it | Reference the core by `sha`. Never copy it |
| An instance full of placeholders | Open questions with dates in `STATUS.md` |
| A bundle with every tool loads too many descriptions in every session | Bundles by role, and `bundles/all` only for those who work across roles |

## What this produces

- The private repository `<company>-team-os`, complete and tested.
- `docs/inventory.md` and the first decision record, `0001-adopt-team-os.md`.
- One onboarding checklist per person, and one pilot report.
- `STATUS.md` with every open question and its date.

## Completion criteria

- Every DCL declaration is approved, or recorded as an open question.
- The install from the marketplace works in an isolated configuration, at the pinned `sha`.
- The pilot worked a real task.
- The CI validates the marketplace and checks for core updates.

## Sources

The ideas come from these sources. No text was copied from any of them:
- Claude Code documentation (consulted 2026-12-21):
  - `plugins/marketplace-reference`: the `git-subdir` source with `url`, `path`, `ref` and `sha`;
  - `plugins/dependencies`: dependencies, bundles of plugins for a team, and the cross-marketplace allowlist;
  - `plugins/host-marketplace`: private repositories, credentials, and why a version must change;
  - `plugins/org`: what project settings do and do not install.
- A test run on Claude Code 2.1.353 in an isolated configuration (2026-12-21): a version range on the dependency overrides the `sha` pin.
- Copier (`copier update`, the answers file) and cruft (`cruft check` in CI), for keeping a generated project current with its template.
- GitHub Spec Kit presets and Agent OS profiles: a company layer stacked on a shared base.
- empresa-os, `empresa-nueva` (MIT): interview first, no placeholders, the first decision record, and no repository without asking.
- The company brain's instance: one place for company data, validated in CI, and the cost of copying the engine's plugin.
