# How spec-driven tools and open methodologies build a system

**Date:** 2026-12-21.

**Method.** A research subagent read the actual templates, commands and skills from each repository's `main` branch, plus the documentation pages and articles, all consulted on 2026-12-21. This records what their documents and prompts say, not how the tools behave in practice.

**Legend:** [F] fact from the source · [I] interpretation.

## Sources

| Source | License | What was read |
|---|---|---|
| github/spec-kit | MIT | The command templates, the agentic SDD reference, and the guides on persisting specs, evolving specs, complex features and contract-driven development |
| AWS Kiro | Documentation license not found | Specs, feature specs, best practices, steering, correctness |
| Fission-AI/OpenSpec | MIT | Concepts, workflows, commands |
| obra/superpowers | MIT | `brainstorming`, `writing-plans`, `executing-plans`, `subagent-driven-development`, `test-driven-development` |
| EveryInc/compound-engineering-plugin | MIT | The guides for `ce-brainstorm`, `ce-plan` and `ce-work` |
| humanlayer, riptide-rpi plugin | Apache-2.0 | The research, design-discussion, structure-outline, plan and implement skills |
| anthropics/claude-plugins-official, `feature-dev` | Apache-2.0 | The command and its agents |
| Claude Code documentation | Not open; ideas only | `best-practices`, `permission-modes` |
| Böckeler, martinfowler.com (2025-10-15); Thoughtworks Radar; O'Reilly Radar (2026-03-20, 2026-08-17) | Articles | Analyses and criticism of SDD |

## What each one does

- **Spec Kit**
  - [F] Phases: constitution, specify, clarify, plan, checklist, tasks, analyze, implement, converge. Only `specify` is required before planning.
  - [F] The spec holds prioritized, independently testable stories with Given/When/Then scenarios, and allows at most three marked clarifications.
  - [F] Tests are optional unless the spec or the constitution asks for TDD.
  - [F] `analyze` is read-only. `converge` compares what was built with the spec and only adds tasks.
  - [F] It documents four models for the spec after implementation, and admits that no command reconciles the spec, the plan and the tasks.
- **Kiro**
  - [F] Requirements in `WHEN … THE SYSTEM SHALL …` form, then design, then tasks. A bugfix has its own short spec.
  - [F] The specs are versioned and meant to be refined continuously, but syncing them with the code is manual.
  - [F] An optional feature derives property-based tests from the requirements, and declares that this is evidence, not proof.
- **OpenSpec**
  - [F] A living spec per domain. Each change is a folder: a proposal, spec deltas (added, modified, removed), a design with architecture decisions, and tasks.
  - [F] Archiving a change merges its deltas into the living spec, so the spec updates by construction.
  - [F] Rigor is progressive: a light spec by default, and a full one for contracts, migrations, security, or work across teams.
  - [F] Its content rule: if the implementation can change without changing visible behavior, the detail does not belong in the spec.
- **superpowers**
  - [F] Brainstorm, then a written design with two or three approaches, then a plan, then execution.
  - [F] A hard gate forbids any code before the person approves the design. A fresh subagent reads the design, and only the questions the person alone can answer go to the person.
  - [F] After the plan is approved, execution is continuous. It stops only for irreversible, security-sensitive or external effects, or a broken plan.
  - [F] TDD is mandatory. It warns that a plan several times longer than its spec is a transcription of the program.
- **Compound Engineering**
  - [F] Requirements, actors, flows and acceptance examples carry IDs, and test scenarios cite the example they cover.
  - [F] Before researching, it chooses among three output weights: direct, a chat brief, or a durable plan. In doubt it takes the heavier one, and anything touching authentication, payments, migrations or external contracts is always durable.
  - [F] Decisions settled in the session are not asked again unless new evidence invalidates them.
- **HumanLayer**
  - [F] Research questions come first. The research only describes what exists, without the ticket and without recommendations.
  - [F] Design questions start open, and only the person closes them.
  - [F] Phases are vertical slices that cross layers, each verifiable on its own.
- **feature-dev**
  - [F] Discovery, exploration, clarifying questions, then two or three architectures (minimal, clean, pragmatic) with a recommendation.
  - [F] No implementation without approval. Quality review follows, and there is no test phase.
- **Claude Code documentation**
  - [F] An interview produces a `SPEC.md`, and a fresh session builds from it.
  - [F] Give the agent a check that comes back pass or fail.
  - [F] Review the diff against the spec, skipping style.

## Criticism of SDD, and the mitigations taken

| Criticism | Source | Mitigation in team-os |
|---|---|---|
| One heavy flow for every size | Böckeler | Three sizes, chosen first |
| Long specs are hard to review | Böckeler; Thoughtworks Radar | Behavior-only specs, a few criteria, a fresh reader |
| False sense of control: agents ignore the spec | Böckeler | Executable verification, and review against the spec |
| Specs drift, and agents follow the code | O'Reilly Radar (Eisele, 2026-08-17) | The spec updates in the same change that closes each phase, and is reconciled at close |
| It becomes waterfall | O'Reilly Radar (Loukides, 2026-03-20) | Vertical phases, throwaway spikes, and stopping on new evidence |

## Gaps

[I] These are the gaps the comparison suggests:
- **Nobody links acceptance criteria to failing tests automatically.** The link is only an ID convention.
- **Keeping the spec alive after delivery is manual everywhere except OpenSpec,** and OpenSpec achieves it with its own format.
- **None defines when outside research is needed.**
- **Decision records are scattered** inside change documents, and none integrates the status and supersession of a decision record.
- **None measures how much each review gate is worth.**

## Not read

- Kiro's documentation license and its approval mechanics.
- The original sources on the walking skeleton.
- The reference files and subagent prompts of superpowers, Compound Engineering and HumanLayer.
- Articles seen only through search snippets.
