# 0016. Build systems with sized ceremony, a living spec and vertical phases

- **Status:** accepted
- **Date:** 2026-12-21
- **Decider:** Daniel Rivas Pareja

## Context

[ADR 0003](0003-combine-spec-driven-and-test-driven-development.md) decided that building a system combines spec-driven and test-driven development. This record decides how.

**What real teams already do.** The first adopting company's projects already practice a mature form of this:
- One folder per initiative, holding a living status document. It covers what you need to know, a dated and measured diagnosis, what already exists, the design, the phases, a numbered decisions table with the owner's verbatim approval, and a log.
- One folder per phase, with its scope, plan, verification and a closing note.
- Another project keeps research, decisions with tables of verified facts, design, sources and evidence in numbered folders.

**What the open tools do** ([research](../research/2026-12-21-spec-driven-prior-art.md)):
- Spec Kit, Kiro and OpenSpec all write a spec before code, but leave tests optional, and none links acceptance criteria to tests automatically.
- Compound Engineering and OpenSpec scale the weight of the process to the size of the change.
- OpenSpec keeps the spec alive by merging each change back into it.
- superpowers forbids code before the design is approved.
- HumanLayer cuts work into vertical phases.

**The criticism.** Spec-driven tools apply one heavy flow to every size: one turned a small bug into four stories and sixteen criteria (Birgitta Böckeler, martinfowler.com, 2025-10-15). Their specs are hard to review (Thoughtworks Radar), and specs drift away from the code (O'Reilly Radar, 2026).

## Decision

The `build-system` methodology:

1. **Chooses its size first:**
   - **1. Small feature:** the extended pull request record.
   - **2. Initiative:** a folder.
   - **3. System:** a folder plus vision and scope, decision records and architecture.

   When in doubt, the heavier size. Anything that touches a contract or a risk surface is at least size 2.
2. **Keeps an initiative folder** with fixed English file names: `STATUS.md`, `spec.md`, `research.md`, `design.md`, and `phases/F<n>-<slug>/` holding `PLAN.md`, `VERIFICATION.md` and `DONE.md`.
   - The content follows the language the company declares.
   - Initiatives that already exist in another format stay as they are.
3. **Links SDD and TDD by ID.**
   - Each acceptance criterion has an ID, and each test names the criterion it covers.
   - Each phase's `VERIFICATION.md` maps every criterion to its evidence, and is written before implementing.
   - The validator will later check that no criterion lacks a test or evidence.
4. **Keeps the spec alive.**
   - It describes visible behavior only.
   - It is updated in the same change that closes each phase.
   - When the initiative closes, it is reconciled with what runs.
   - A phase's documents become history once `DONE.md` exists.
5. **Plans in vertical phases.** Each phase has a visible result, can be verified on its own, and has a named rollback. A new system starts with a thin end-to-end skeleton.
6. **Keeps the person in four places:**
   - the frame;
   - each design decision, one at a time and with full context;
   - the merge and the production authorization of each phase;
   - the closing verdict.

   No code is written before the design is approved. Once a plan is approved, execution is continuous.

## Alternatives considered

### Adopt Spec Kit, Kiro or OpenSpec as they are
Why not:
- they impose their own formats;
- they leave TDD optional;
- none of them researches with judgment ([ADR 0015](0015-research-with-judgment-as-a-shared-step.md));
- none presents decisions one at a time.

### One flow for every size
Why not: this is the most repeated criticism of spec-driven development, and it trains people to skip the process.

### Four documents per phase, as the existing practice has
Why not: the phase README and the plan repeated the scope. The plan absorbs it.

### Throwaway specs per change
Why not: the agreed behavior is lost, and it is exactly what the next initiative needs to read.

### Let each company choose the file names
Why not: the validator and the skills would have to read that configuration to find the documents. Fixed names cost nothing in comprehension, since agents read them.

## Consequences

- **Good:**
  - Small things stay light.
  - Large things get a spec that people can review and that stays true.
  - Every criterion is traceable to a test.
  - Decisions are made where the person sees the full picture.
- **Bad:**
  - Size 2 and 3 initiatives cost several documents.
  - The criterion-to-test check depends on a validator that does not exist yet.
  - Existing initiatives in another format coexist with new ones.
- **Ties us to:** the fixed file names and the ID convention, which other methodologies and the validator will rely on.

## How we will know it was wrong

Teams pick size 1 to avoid the documents when the work clearly needed a folder, or specs are approved without being read, or `STATUS.md` and `spec.md` lag behind what runs.
