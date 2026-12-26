# Status

**Last update:** 2026-12-26
**Stage:** the core standard and all eight methodologies of v1 are written, and the core is public. The first company instance was built and published privately on 2026-12-26; its pilot with one person is next.

## Done

- **2026-12-20:**
  - Inventory of the tools this one must not duplicate.
  - Research with sources: [`docs/research/`](docs/research/).
  - Design decisions: [ADR 0001 to 0014](docs/decisions/).
  - Repository skeleton, with pre-commit (gitleaks) and CI.
- **2026-12-21:**
  - Methodology 1 accepted, **resolve an issue**: [`resolve-issue`](plugins/team-os/skills/resolve-issue/SKILL.md).
    - The maintainer asked for an explicit research step. It became the shared working method in [`standard/working-method.md`](plugins/team-os/standard/working-method.md) ([ADR 0015](docs/decisions/0015-research-with-judgment-as-a-shared-step.md)).
    - Prior art: [`docs/research/2026-12-21-issue-resolution-prior-art.md`](docs/research/2026-12-21-issue-resolution-prior-art.md).
  - Methodology 2 accepted, **build a system**: [`build-system`](plugins/team-os/skills/build-system/SKILL.md).
    - It has three sizes, an initiative folder with fixed English file names, a living spec, vertical phases, and acceptance criteria linked to tests by ID ([ADR 0016](docs/decisions/0016-build-systems-with-sized-ceremony-and-a-living-spec.md)).
    - Templates: [`templates/documents/initiative/`](plugins/team-os/templates/documents/initiative/).
    - Prior art: [`docs/research/2026-12-21-spec-driven-prior-art.md`](docs/research/2026-12-21-spec-driven-prior-art.md).
  - Methodology 3 accepted, **review code**: [`review-code`](plugins/team-os/skills/review-code/SKILL.md).
    - It reuses the built-in `/code-review` for correctness, and adds conformance and risk lenses, validation of every finding, three risk levels and four modes.
    - Two read-only subagents, [`reviewer`](plugins/team-os/agents/reviewer.md) and [`validator`](plugins/team-os/agents/validator.md), and a [`REVIEW.md` template](plugins/team-os/templates/repo/REVIEW.md) ([ADR 0017](docs/decisions/0017-reuse-the-built-in-review-and-add-conformance-and-validation.md)).
    - `resolve-issue` and `build-system` now hand their reviews to it.
    - Prior art: [`docs/research/2026-12-21-code-review-prior-art.md`](docs/research/2026-12-21-code-review-prior-art.md).
  - Methodology 4 accepted, **run an analysis**: [`run-analysis`](plugins/team-os/skills/run-analysis/SKILL.md).
    - It combines structured problem solving, data checks, explicit judgment and a pyramid with the answer first.
    - Three kinds of question and three sizes ([ADR 0018](docs/decisions/0018-analyze-with-problem-solving-data-checks-and-a-pyramid.md)).
    - Templates: [`templates/documents/analysis/`](plugins/team-os/templates/documents/analysis/).
    - `review-code` gains an analysis lens in mode D.
    - Prior art: [`docs/research/2026-12-21-analysis-prior-art.md`](docs/research/2026-12-21-analysis-prior-art.md).
  - The working method gains an **access ladder** for research: search, read raw, fetch, browser, ask the person. Its key rule is that no decisive claim rests on a secondary summary when the browser can reach the primary source ([ADR 0019](docs/decisions/0019-climb-an-access-ladder-and-use-the-browser-for-research.md)).
  - Methodology 5 accepted, **handle an incident**: [`handle-incident`](plugins/team-os/skills/handle-incident/SKILL.md).
    - A person leads and authorizes every production action, and the agent investigates read-only, keeps the timeline, proposes and drafts.
    - Ten steps, from declaring to closing the actions. Repairing the damage is a step of its own, and postmortems use systemic causes and contributing factors ([ADR 0020](docs/decisions/0020-a-person-leads-incidents-and-authorizes-every-production-action.md)).
    - Templates: the live [incident record](plugins/team-os/templates/documents/incident/incident.md), the [postmortem](plugins/team-os/templates/documents/postmortem.md) adapted from empresa-os, and the instance's [incident runbook](plugins/team-os/templates/instance/incident-runbook.md).
    - With it, the five methodologies the maintainer asked for at the start are complete.
  - **The rule format and the shape of the core standard,** accepted ([ADR 0021](docs/decisions/0021-write-each-rule-as-a-block-with-strength-state-and-a-ratchet.md)):
    - one block per rule, ids that are never reused, two axes (MUST or SHOULD, and warn or block);
    - a two-sided debt ratchet, exceptions marked in the code, variants between levels, and amendments by class;
    - six principles and nine areas.

    Files: [`standard/README.md`](plugins/team-os/standard/README.md), [`standard/rule-format.md`](plugins/team-os/standard/rule-format.md), and a [template](plugins/team-os/templates/documents/standard-area.md) for company and project areas.
  - **Area WRK accepted:** nine rules in [`standard/work.md`](plugins/team-os/standard/work.md).
    - Six rules are enforced only by review.
    - Three wait for guards: a worktree hook, a `Stop` hook asking for evidence, and the production-command hook.
  - **Area GIT accepted:** nine rules in [`standard/git.md`](plugins/team-os/standard/git.md).
    - Four wait for cheap guards: a `pre-commit` identity check, and three Claude Code hooks (staging by path, force-push, `--no-verify`).
    - Five are enforced by review.
  - **Area COD accepted:** nine rules in [`standard/code.md`](plugins/team-os/standard/code.md).
    - Two have existing lint rules as guards: Ruff, ESLint and typescript-eslint.
    - Four wait for guards to build.
    - Three are enforced by review.
  - **Area ARC accepted:** fourteen rules in [`standard/architecture.md`](plugins/team-os/standard/architecture.md).
    - Six wait for guards to build.
    - Eight are enforced by review.
  - **Area TST accepted:** nine rules in [`standard/testing.md`](plugins/team-os/standard/testing.md).
    - Three wait for guards: the validator for fixes, the validator for acceptance criteria, and a hook for masked exit statuses.
    - Six are enforced by review.
  - **Area SEC accepted:** ten rules in [`standard/security.md`](plugins/team-os/standard/security.md).
    - Its evidence comes from public sources only.
    - Two have existing guards: gitleaks and Ruff `S608`.
    - Four wait for guards to build.
    - Four are enforced by review.
  - **Area OPS accepted:** nine rules in [`standard/operations.md`](plugins/team-os/standard/operations.md).
    - Two wait for guards: a post-deploy check, and a cleanup check.
    - Seven are enforced by review.
  - **Area LLM accepted:** eight rules in [`standard/llm.md`](plugins/team-os/standard/llm.md).
    - Three wait for guards: a pre-publication evaluation, a credit and spend warning, and a model retirement warning.
    - Five are enforced by review.
  - **Area DCL accepted:** ten declarations in [`standard/declarations.md`](plugins/team-os/standard/declarations.md) ([ADR 0023](docs/decisions/0023-declare-choices-in-the-instance-and-in-each-repositorys-team-os-block.md)).
    - Company declarations live in the instance, and project declarations in the team-os block of each repository's `AGENTS.md`, with a template for each.
    - **The core base standard is complete:** nine areas, 87 rules, all in `warn`.
  - **Methodology 6, `create-instance`, accepted** ([ADR 0024](docs/decisions/0024-build-each-company-instance-from-an-inventory-with-role-bundles-and-a-pinned-public-core.md)):
    - five phases, with an inventory before any question, and declarations approved one at a time;
    - bundles by role, plus a bundle with everything;
    - the public core pinned by `sha`, depended on without a version range;
    - an isolated install test and a pilot before the rollout;
    - `core.lock`, and a CI check for core updates.

    It settles ADR 0012's open question: the core is public from the start.
  - **Methodology 8, `amend-standard`, accepted** ([ADR 0027](docs/decisions/0027-amend-the-standard-through-one-classified-recorded-flow.md)):
    - eleven classes of change, each with its evidence, approver and record;
    - the approval recorded verbatim;
    - delivery by level, and proposals upward without company data;
    - a hook that asks before any edit to a standard file, and a CI check that turns red without a history line. Both are still to build.

    With it, the eight methodologies of v1 are written.
  - **Methodology 7, `adopt-repo`, accepted** ([ADR 0026](docs/decisions/0026-adopt-repositories-by-rescuing-first-at-two-levels-and-in-fleets.md)):
    - rescue before writing, with a rescue map the lead approves;
    - two levels, basic and full, and a fleet mode that brings a whole set of repositories to the basics in one pass;
    - a credential scan of the history at every adoption, rotated before any baseline;
    - `.team-os/adoption.json`, so adoption is repeatable;
    - skills for Codex and OpenCode through a per-person export to `~/.agents/skills`, replaced on 2026-12-24 by their own loaders ([ADR 0034](docs/decisions/0034-reach-codex-and-opencode-through-their-own-loaders-with-a-note-on-the-plugin-root.md)).

    It settles four open questions: how Codex and OpenCode receive skills, how they treat `when_to_use`, where the team-os block comes from, and where each person's setup lives (the onboarding of `create-instance`).
  - **The core is public** (2026-12-21, approved by the maintainer; [ADR 0024](docs/decisions/0024-build-each-company-instance-from-an-inventory-with-role-bundles-and-a-pinned-public-core.md)):
    - accepted records were redacted under [ADR 0025](docs/decisions/0025-redact-accepted-records-that-hold-data-that-must-not-be-public.md), and the git history was rewritten to match;
    - CI runs that pointed at the old history were deleted;
    - a final scan of the tree, the history, the refs and the repository found nothing, and gitleaks found no leaks;
    - the plugin installs from the public marketplace with no credentials.
  - **Each company's toolbox and code patterns live in its instance** ([ADR 0022](docs/decisions/0022-keep-each-companys-toolbox-and-patterns-in-its-instance.md)):
    - the instance plugin declares the plugins its people need as dependencies, possibly bundled by role;
    - DCL requires the declaration;
    - the "create a company instance" methodology builds the content.
  - **The hooks are a mod and the validator is a Node script, with one shared reader** ([ADR 0028](docs/decisions/0028-write-hooks-as-a-mod-and-the-validator-in-node-with-one-shared-reader.md)):
    - the mod runs inside Claude Code with nothing installed, and each guard fails closed;
    - the reader is plain JavaScript inside the plugin, with pure functions that both pieces use;
    - pre-commit and CI back the mod, because each layer can be turned off.

    Research: [`docs/research/2026-12-21-hook-and-validator-runtime.md`](docs/research/2026-12-21-hook-and-validator-runtime.md).
  - **The validator's first phase, the standard, is built** ([initiative](docs/initiatives/validator/STATUS.md)):
    - it checks the format of the standard at any level, writes `index.json`, and checks links and anchors;
    - it runs in CI on Linux and Windows and in pre-commit, and replaces the checker that lived outside the repository;
    - 51 tests: one seeded mistake per check, each seen to fail without its check.
  - **The validator's second phase, the plugin, is built:**
    - a plugin that changes without a higher version fails pre-commit and CI;
    - each skill's frontmatter is checked against the open standard and our limits.
  - **The validator's third phase, amendments, is built:** a rule that changes without its History entry fails pre-commit and CI, as ADR 0027 asks. So does a removed rule, a revived id, an owner's entry without its approver, and History rewritten.
  - **The validator's fourth phase, a company instance, is built:** declarations, `core.lock` and the incident runbook are checked, and a declarations file is no longer mistaken for an area of rules.
  - **The validator's fifth phase, an adopted repository, is built:** the block, settings, exceptions and debt are checked, and company repositories run it through pre-commit and a reusable workflow.
  - **Eleven rules name the validator as their guard** (TO-DCL-1 to TO-DCL-10, TO-SEC-2), by editorial amendment through `amend-standard`. The queue of MUST rules waiting for a guard drops from 38 to 27.
  - **The validator initiative is closed** with the verdict "scale", accepted by the maintainer.
  - **Its lesson is a new rule, TO-TST-10, in `warn`:** a test or guard gives the same verdict on every machine. The core holds 88 rules.
  - **The validator follows it:** REP-07 no longer counts a clone's own exclude file, a person's git template or case-insensitive matching.

- **2026-12-22 to 2026-12-24:**
  - **The hooks are built** ([initiative](docs/initiatives/hooks/STATUS.md)), as a mod that reuses the validator's reader, in five phases. In adopted repositories they refuse staging everything, rewriting a shared branch, and a force push without a lease; they refuse once and then ask before skipping git hooks, a production command, or a command they cannot read (D-7, D-8). In every folder, a credential file is shown with its values hidden and staging one is refused (D-10), and the first edit to the standard in a conversation is guided (ADR 0033).
  - **Seven rules name their guard,** by editorial amendment. The queue of MUST rules waiting for a guard drops from 27 to 23.
  - **The hooks initiative is closed** with the verdict "scale", accepted by the maintainer. Its lesson: `build-system` measures the appetite in hours of work.
  - **Codex and OpenCode receive the skills without an export script** ([ADR 0034](docs/decisions/0034-reach-codex-and-opencode-through-their-own-loaders-with-a-note-on-the-plugin-root.md)), as a small feature in one pull request:
    - Codex installs the plugin from the company marketplace, at the commit the instance pins;
    - OpenCode reads a clone of the core;
    - each skill says where `${CLAUDE_PLUGIN_ROOT}` points, and the validator checks it (PLG-09).

- **2026-12-25:**
  - **Skill activation is measured** ([ADR 0035](docs/decisions/0035-measure-skill-activation-with-a-plugin-eval-suite-that-ships-in-the-plugin.md), [research note](docs/research/2026-12-25-skill-activation-in-spanish.md)), as a small feature in one pull request:
    - a suite of 25 requests in Spanish, in `plugins/team-os/evals/activation/`, run with `claude plugin eval`;
    - a blind set found that a credential exposed with nothing down did not reach `handle-incident`, and that two kinds of question about numbers did not always reach `run-analysis`;
    - both skills now trigger on them, and every request reaches its skill in every run, on Opus 5.6 and Sonnet 5.6.

## Next

1. **The validator is built** ([`docs/initiatives/validator/`](docs/initiatives/validator/STATUS.md), closed 2026-12-21, verdict "scale"): 55 checks at its close and 58 today, and pre-commit and a reusable workflow for company repositories. **The hooks are built** ([`docs/initiatives/hooks/`](docs/initiatives/hooks/STATUS.md), closed 2026-12-24, verdict "scale"): a mod that guards staging, shared branches, skipped hooks and production commands in adopted repositories, and credentials and the standard in every folder ([ADR 0028](docs/decisions/0028-write-hooks-as-a-mod-and-the-validator-in-node-with-one-shared-reader.md), [ADR 0031](docs/decisions/0031-outside-adopted-repositories-guard-credentials-and-the-standard-and-let-a-failure-pass.md), [ADR 0033](docs/decisions/0033-guide-the-agent-once-before-it-edits-the-standard-and-let-the-person-approve-in-the-chat.md)). **Codex and OpenCode receive the skills** through their own loaders, without an export script ([ADR 0034](docs/decisions/0034-reach-codex-and-opencode-through-their-own-loaders-with-a-note-on-the-plugin-root.md)).
   - Follow-up of the hooks, their F6: the warnings of TO-TST-8, TO-WRK-1 and TO-WRK-5.
   - Follow-up of the validator, its F6: fail when an acceptance criterion has neither a test nor evidence (TO-TST-6, [ADR 0016](docs/decisions/0016-build-systems-with-sized-ceremony-and-a-living-spec.md)), and when a fix touches no test (TO-TST-1).
   - Follow-up of [ADR 0034](docs/decisions/0034-reach-codex-and-opencode-through-their-own-loaders-with-a-note-on-the-plugin-root.md):
     - `review-code` relies on Claude Code's `/code-review`, which Codex and OpenCode lack, so its correctness lens needs a fallback there;
     - in a logged-in Codex session, confirm that the model follows the plugin-root note and that the mod's `hooks/hooks.json` raises nothing.
2. **The first company instance is built** (2026-12-26), outside this repository: one marketplace with four role bundles, each person installs one. From GitHub, in an isolated configuration, the developers' bundle installed its 6 dependencies in 42 seconds, and the session loaded all 13 skills. Next, its pilot with one person. Its people's real requests can then join the activation suite ([ADR 0035](docs/decisions/0035-measure-skill-activation-with-a-plugin-eval-suite-that-ships-in-the-plugin.md)). What building it taught the core, to propose as changes:
   - **The skill listing is tight.** Claude Code gives the listing 1% of the context window and drops the descriptions of the least-used skills first (`skills` and `settings`, consulted 2026-12-26). team-os alone takes about 1,874 tokens (`claude plugin details`), against about 2,000 at a 200k window. `create-instance`'s onboarding should set `skillListingBudgetFraction`, and the skills' descriptions should get shorter.
   - **A skill kept in a repository that is not a plugin** can be listed in the instance's marketplace with `git-subdir` and `"skills": ["./"]`, without copying it (tested 2026-12-26). `instance-layout.md` can say so.
   - **An organization's CI may not run,** for example when its Actions billing is blocked. The onboarding can say that pre-commit is then the gate.

## Open questions, to settle when they come up

| Question | Where it came from |
|---|---|
| Where an instance lives when the company already runs an empresa-os monorepo: inside it, or in a separate repository | [ADR 0011](docs/decisions/0011-ship-everything-the-agent-needs-inside-the-plugin.md) |
| Claude-only frontmatter fields (such as `disable-model-invocation`) in skills with side effects: decide skill by skill | [ADR 0005](docs/decisions/0005-make-agents-md-the-single-instruction-file.md) |
| Whether `autoUpdate` declared in a project's `.claude/settings.json` is honored | [ADR 0012](docs/decisions/0012-distribute-through-a-company-marketplace.md) |
| Whether the local `/code-review` honors the `REVIEW.md` exclusions and nit cap on an unprotected default branch. The managed service does not; the local documentation says nothing | [ADR 0017](docs/decisions/0017-reuse-the-built-in-review-and-add-conformance-and-validation.md) |
| What a normal review costs in plan usage. Measure it on the first real reviews | [ADR 0017](docs/decisions/0017-reuse-the-built-in-review-and-add-conformance-and-validation.md) |
| The browser rung was unavailable on 2026-12-21 because the Claude in Chrome extension was not connected. Connect it, then run `/chrome` | [ADR 0019](docs/decisions/0019-climb-an-access-ladder-and-use-the-browser-for-research.md) |
| Propose to empresa-os, from a session in that repository, the same change of "root cause" to "systemic causes and contributing factors" | [ADR 0020](docs/decisions/0020-a-person-leads-incidents-and-authorizes-every-production-action.md) |

## Risks

| Risk | Impact if it happens | Mitigation | State |
|---|---|---|---|
| The name is generic and crowded: "TeamOS" products and multi-agent "team OS" plugins exist | People searching find other things | The first line of every description says it is for the human engineering team | accepted ([ADR 0010](docs/decisions/0010-name-the-project-team-os.md)) |
| A rule depends on a skill that the agent never opens | The rule silently does not apply | Always-on rules are placed by type, never only inside a skill | designed ([ADR 0004](docs/decisions/0004-place-always-on-rules-by-their-type.md)) |
| Everything binding goes through one owner | The owner becomes a bottleneck | Anyone can add a warn-only rule; only binding changes need the owner | designed ([ADR 0014](docs/decisions/0014-one-owner-approves-what-binds.md)) |
| Mods are new, and Anthropic, an administrator or a flag can turn them off | The guards stop protecting anyone | pre-commit and CI check the same things after the fact | accepted ([ADR 0028](docs/decisions/0028-write-hooks-as-a-mod-and-the-validator-in-node-with-one-shared-reader.md)) |
| Rules derived from a company's documents | Copying their text would carry that company's rights | The core takes only general ideas, rewritten in its own words, never text | accepted ([ADR 0013](docs/decisions/0013-keep-the-core-personal-and-mit.md)) |
