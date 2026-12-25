---
name: build-system
description: Build a new system, a large feature, or any change that touches a contract or needs a choice between real alternatives, spec-driven and test-driven together. Frame the problem, measure what exists, research, write a living spec with acceptance criteria, compare designs, plan vertical phases, then build each phase test-first and verify it in the real environment. Use when the work is bigger than one issue.
when_to_use: >-
  Trigger phrases: "desarrolla", "construye", "diseña el sistema", "nueva funcionalidad",
  "nuevo módulo", "nuevo servicio", "arquitectura de", "cómo construimos", "iniciativa",
  "build a new", "design the architecture", "new feature", "new service".
license: MIT
---

# Build a system

> Paths that start with `${CLAUDE_PLUGIN_ROOT}` are in this skill's plugin. If that name reached you as it is, it means the folder two levels above the one that holds this file.

Take a system or a large feature from the request to phases running in production, with a specification that stays true to what was built.

Four rules hold throughout:

1. **No code before the design is approved.** The only exception is a spike that is labelled as throwaway and gets deleted.
2. **Every acceptance criterion has an ID, and every test names the criterion it covers.** Nothing is done while a criterion has neither a test nor evidence.
3. **The person decides, one decision at a time**, with the full context of each decision (`references/decisions.md`). A settled decision is not reopened unless new evidence appears.
4. **The spec describes visible behavior and stays alive.** It is updated in the same change that closes each phase.

Talk to the person in their language. Documents in the repository follow the language the company declares. Their file names are the ones below, in English, so the tools can find them.

The steps follow the shared working method in `${CLAUDE_PLUGIN_ROOT}/standard/working-method.md`. Research here is usually level 2 or 3.

## Choose the size first

| Size | When | Documents |
|---|---|---|
| **1. Small feature** | One phase, and at most one decision | The pull request record, extended with a spec and a design (`references/small-feature.md`). No folder |
| **2. Initiative** | Several phases, or it touches a contract or a risk surface (security, money, production data, migrations) | The initiative folder |
| **3. System** | A new system, or work across repositories | The initiative folder, plus a vision-and-scope section in `spec.md`, decision records, and an architecture design |

When in doubt, take the heavier size. Anything that touches a contract or a risk surface is at least size 2.

## The initiative folder

Initiatives live where the repository's team-os block says. Templates are in `${CLAUDE_PLUGIN_ROOT}/templates/documents/initiative/`.

```
<initiatives>/<slug>/
├── STATUS.md        living: what you need to know, where each phase is, decisions, log
├── spec.md          living: problem, success criterion, acceptance criteria with IDs, out of scope
├── research.md      findings with source and date: adopt, adapt, or discard
├── design.md        two or three approaches compared, the one chosen, patterns, contracts, rollout and rollback
└── phases/F<n>-<slug>/
    ├── PLAN.md          scope, changes by file, which test covers which criterion, risks, independent review
    ├── VERIFICATION.md  written before implementing: how each criterion is checked, and where
    └── DONE.md          where it runs, how to roll back, what remains
```

Decisions that would be expensive to reverse also get a decision record in the repository's decisions folder. The rest live in the decisions table of `STATUS.md`.

Initiatives that already exist in another format stay as they are. New ones follow this layout.

## Steps

### Analyze

**1. Frame.** Write down:
- the request, verbatim, with who asked and when;
- the problem, and who it is for;
- a **success criterion** that can be measured, written before you look at any numbers;
- the **appetite**: how many hours of work the result is worth. Count them in §6 of `STATUS.md`, by sitting, and warn the person when a quarter is left. A "session" or a "day" cannot be checked afterwards;
- what is out of scope;
- the size.

Open the folder and fill §0 of `STATUS.md`.
*Human checkpoint 1:* the person approves the frame, the size and the appetite.
*Done when:* the frame is approved.

**2. Measure and map.** In `STATUS.md`:
- **§1, the measured diagnosis, dated.** Every figure carries the query or the command that produced it.
- **§2, what already exists:** the code, the data and who reads it, the systems, past decisions, and the rules of the standard that apply.

Then write the questions that research must answer.
*Done when:* the diagnosis has figures with their source, and the research questions are written.

### Review

**3. Describe what exists, without recommending yet.** Read the code and the data you will change until you can explain how they work today. Keep what you would like out of it, so it does not bias the reading. Before you touch a core component, write characterization tests that pin down its current behavior.
*Done when:* §2 explains today's behavior, and the characterization tests exist.

### Research

**4. Research.** Apply the working method at the level the case needs, usually 2 or 3:
- similar systems, open source, experts and the state of the art;
- the domain sources the company instance declares.

Write each finding to `research.md` with its decision: adopt, adapt or discard.
*Done when:* every research question has an answer or an explicit "not found".

### Propose

**5. Specify.** Write `spec.md` (`references/spec-writing.md`):
- acceptance criteria with IDs, in a checkable form ("Given … when … then …");
- non-functional requirements, with numbers;
- what is out of scope.

At most three open questions may remain before design. Then review the spec with `review-code` in mode D, which uses a fresh-context reader. Only the questions the person alone can answer go to the person.
*Done when:* the spec is complete and the fresh reader found no unanswered gap.

**6. Design with alternatives.** In `design.md`, compare two or three approaches (the minimal, the clean and the pragmatic), with their costs, and recommend one. Then:
- name the patterns you use, and why;
- give each contract a single owner, a version and its semantics (idempotency, errors, ordering);
- keep migrations additive (expand, then contract);
- write the rollout and the rollback.

Present each open decision on its own (`references/decisions.md`).
*Human checkpoint 2:* the person decides, one decision at a time. **No code is written before the design is approved.**
*Done when:* every decision is recorded with the person's approval.

**7. Plan in vertical phases.** Cut the work into phases (`references/phases.md`):
- Each phase delivers a visible result and can be verified on its own. Never cut it as "first the schema, then the API, then the screen".
- For a new system, the first phase is a thin skeleton that runs end to end.

For each phase, write `PLAN.md` and `VERIFICATION.md` before any code, and review the plan with `review-code` in mode D.
*Done when:* the phases table in `STATUS.md` is filled, and the first phase has its plan reviewed and its verification written.

### Build, one phase at a time

**8. Test first.** Each test names the criterion it covers, for example "covers AE3". Hold red-green, and apply the evidence discipline of `resolve-issue` (`${CLAUDE_PLUGIN_ROOT}/skills/resolve-issue/references/evidence-ladder.md`). Work in your own worktree, and stage files by explicit path.

Once the plan is approved, execution is continuous, and every judgment call is recorded in the log of `STATUS.md`. Stop only for:
- something irreversible;
- something security-sensitive;
- an effect outside the worktree (a merge, a push, production);
- a plan that turns out to be wrong.

*Done when:* every criterion of the phase has its test, and red-green holds.

**9. Verify against `VERIFICATION.md`.** Record evidence for every criterion, in the environment the project's policy allows. Then run `review-code` in mode A against the spec, at the level its risk table gives.
*Done when:* every criterion of the phase has evidence, and no blocking review finding is open.

**10. Deliver the phase.**
1. Open the pull request, linking the criteria and the phase documents.
2. A person merges it.
3. Deploy only with the person's explicit authorization.
4. Verify what is actually serving, and measure it.
5. Write `DONE.md`: where it runs, and how to roll back.
6. Update `STATUS.md` and `spec.md` in the same change.

*Human checkpoint 3:* the merge and the production authorization, phase by phase.
*Done when:* `DONE.md` exists, and `STATUS.md` says where the phase runs.

### Close

**11. Close the initiative.**
1. Give the verdict against the success criterion: scale, iterate or stop.
2. Compare what was built with the spec. Update the spec so it describes what really exists, and turn any gap into a follow-up. Never silently rewrite the intent from the code.
3. Record at most one lesson per wrong belief this work corrected: a warn-only rule proposed through the amend-the-standard flow, a decision record, or a note in the company brain if one is installed.

*Human checkpoint 4:* the person accepts the verdict.
*Done when:* §0 of `STATUS.md` states the verdict, and the spec matches what runs.

## When to stop

| Situation | What to do |
|---|---|
| The appetite is spent | Stop. The person decides whether to cut scope, extend the time, or stop the work |
| New evidence contradicts a settled decision | Stop, and present it as a decision |
| More than three questions remain open in the spec | Do not design yet |
| Research finds something that already solves it, such as a library or a service | Present build-or-adopt as a decision |
| A phase cannot be reviewed in one sitting | Split it |
| A phase plan grows several times longer than its part of the spec | It is transcribing the program. Cut it back to intent and checks |

## Known traps

| What happens | What to do |
|---|---|
| A heavy process lands on something small | Choose the size in step 1 |
| The spec drifts away from the code | Update it in the same change that closes each phase |
| Phases are cut by layer | Cut them vertically, each with a visible result |
| The person receives compressed questions | Present one decision at a time, with its full context |
| The design starts before anything was measured | Write the measured diagnosis first (step 2) |
| A core component changes without characterization tests | Pin down its behavior before changing it (step 3) |
| The agent follows the code instead of the spec | Review against the spec (step 9) |
| Everything ships at once | Use phases, each with a named rollback |

## What it produces

- An initiative folder: `STATUS.md`, `spec.md`, `research.md`, `design.md`, and one folder per phase. For size 1, the extended pull request record instead.
- Decision records for the decisions that are expensive to reverse.
- Tests that each name the criterion they cover.
- Phases running in production, each with its rollback.

## How to tell the whole initiative went right

- The success criterion is met, and measured.
- Every acceptance criterion has a test or evidence.
- The spec describes what actually runs.
- Every decision has the person's approval on record.
- `STATUS.md` states the verdict.

## Sources

The ideas come from these projects. No text was copied from any of them:
- github/spec-kit (MIT): specs with independently testable stories, at most three open questions, reconciling what was built with the spec.
- Fission-AI/OpenSpec (MIT): a living spec that holds behavior only, and process weight that scales with the change.
- obra/superpowers (MIT): no code before the design is approved, a fresh reader for the spec, and continuous execution after approval.
- EveryInc/compound-engineering-plugin (MIT): ceremony chosen by size, and settled decisions that are not reopened.
- humanlayer (Apache-2.0): describing what exists without recommending, and vertical phases.
- anthropics/claude-plugins-official, `feature-dev` (Apache-2.0): two or three designs with a recommendation.
- Analyses of spec-driven development: Birgitta Böckeler (martinfowler.com, 2025-10-15), Thoughtworks Radar, and O'Reilly Radar (2026).
- The practices of real engineering teams.

The comparison is at `docs/research/2026-12-21-spec-driven-prior-art.md` in the team-os repository.
