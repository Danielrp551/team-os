# 0035. Measure skill activation with a plugin eval suite that ships in the plugin

- **Status:** accepted («apruebo,procede», 2026-12-25)
- **Date:** 2026-12-25
- **Decider:** the maintainer
- **Supersedes:** none. It carries out the activation check that [0009](0009-write-agent-facing-content-in-english.md) asks for before v1 closes.

## Context

- **ADR 0009 writes each skill's `description` in English and adds Spanish trigger phrases in `when_to_use`.** It asks for 15 to 20 requests written in Spanish, run against the skills before v1 closes, to see which skills trigger. Until now nothing had checked that people's requests reach the right skill.
- **Known on 2026-12-25:**
  - **Claude Code ships `claude plugin eval`** ([plugin evals](https://code.claude.com/docs/en/plugin-evals.md), consulted 2026-12-24 and 2026-12-25; Claude Code 2.1.358).
    - It runs cases from `<plugin>/evals/`, each a `prompt.md` and its graders, in isolated sessions with the plugin loaded.
    - A `tool_used` grader on the `Skill` tool passes when a named skill was invoked, and it calls no judge model.
    - `--ablation none` skips the no-plugin baseline.
    - A plugin named by its installed name runs the cases in its installed copy.
  - **A pilot of three requests in Spanish** passed all three: two triggered the right skill and a loose question triggered none. It cost 0.40 USD at list price in 37 seconds.
  - **The skills are matched against their `description` and `when_to_use`.** No requests from real people can enter this repository, because it is public.
- **Measured the same day** ([research note](../research/2026-12-25-skill-activation-in-spanish.md)):
  - **20 requests written by the maintainer's session** reached their skill in every run, on Opus 5.6 and on Sonnet 5.6. That session had read the trigger phrases, so the result says little on its own.
  - **30 requests written blind by a fresh subagent** found three misses: a credential pushed with nothing down, and two questions about numbers. Widening the triggers of `handle-incident` and `run-analysis` fixed them, and 12 held-out variants went from 7 of 12 to 12 of 12. No request that needs no skill began to trigger one.
- **Not known:** how well invented requests stand in for real ones.

## Decision

1. **The activation suite lives in `plugins/team-os/evals/activation/`,** with one folder per skill and two requests each, plus `none/` with requests no team-os skill should take. A request that once missed its skill stays as a regression case, added before the fix. The suite ships with the plugin, so a company can run it against the core it installed.
2. **The requests are invented, in Spanish, written the way people type, and never name the skill.** Before trusting a perfect score, new requests are written blind, by an agent that has not seen the skills, and measured once.
3. **Every grader is `tool_used: Skill`.** A case runs 3 times with `--ablation none`.
4. **It passes when each skill's requests trigger that skill in at least 2 of 3 runs, and no request in `none/` triggers a team-os skill.**
5. **It runs locally** when a skill's `description` or `when_to_use` changes, when a skill is added, and when Claude Code's default model changes. It is not a CI gate.

## Alternatives considered

### A script of our own around `claude -p`
Why not: it would rebuild what `claude plugin eval` already does: isolation, repeated runs, transcript grading and a report.

### The skill-creator's `evals/evals.json`
Why not: it iterates one skill inside a conversation, and `claude plugin eval` does not read its format. The suite has to cover all the skills together, because the failure that matters is a request reaching the wrong skill or none.

### Judge-scored graders
Why not: whether a skill was invoked is a fact in the transcript. A judge adds cost and noise to a question that has an exact answer.

### A two-arm run against the no-plugin baseline
Why not: a team-os skill cannot be invoked without the plugin, so the baseline would always be zero. `claude plugin eval` leaves `Skill` graders out of the score in two-arm runs for that reason.

### A gate in CI
Why not, for now: it would need a model credential in the secrets of a public repository, and every change would pay for runs. A company instance can add one later with its own credential.

### Real requests from the team
Why not here: this repository is public. A company instance can add cases with its own people's requests.

## Consequences

- **Good:** activation stops being a guess. A change to a `description` or a `when_to_use`, or a new default model, can be checked in minutes against the same 25 requests. Companies get the same check for the core they pin.
- **Bad:**
  - The requests are invented. The blind check narrows the gap, but the suite can still pass where real requests fail.
  - Each run of the suite costs about 10 USD at list price on the default model and about 5 on Sonnet, counted against the person's plan. Measuring it on 2026-12-25 took 58 USD in all, blind and held-out sets included.
  - The eval folder reaches every machine that installs the plugin, though no session loads it.
  - The result depends on the model, so a pass is a pass for the model that ran.
- **Ties us to:** `claude plugin eval` and its case format. Leaving costs little: each case is a prompt and a one-line pattern.

## How we will know it was wrong

People report that a skill did not trigger, or the wrong one did, on a kind of request the suite says passes. Or a company's real requests, added in its instance, fail where the invented ones pass.
