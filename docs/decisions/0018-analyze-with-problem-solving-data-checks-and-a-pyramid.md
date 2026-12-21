# 0018. Analyze with structured problem solving, data checks, judgment and a pyramid

- **Status:** accepted
- **Date:** 2026-12-21
- **Decider:** Daniel Rivas Pareja

## Context

Teams are asked questions such as:
- why a volume metric dropped in a month;
- why one kind of customer leaves;
- why a forecast's number was not reached;
- what the results of an ML model mean.

Answering them takes technical work, business understanding, judgment, and communication, because many analyses are presented in meetings. The maintainer's teams learned from problem-solving books in the McKinsey tradition, from Barbara Minto's pyramid, and from Howard Marks's *The Most Important Thing*. They also learned from an essay on the diminishing returns of complexity, which retells Joseph Tainter.

**What the first adopting company already does.** Its target-setting analyses follow a mature pattern:
- an executive summary of numbered conclusions, each with its figure;
- explicit definitions of the cohort and the event;
- a uniform measured series;
- a section of measurement traps;
- a plain statement of where evidence is missing;
- a one-page proposal, and the decisions left open for the team.

Another project reconciles actual results with a simulation every month.

**What the research found** ([research](../research/2026-12-21-analysis-prior-art.md)):
- **Problem-solving methods:** Conn and McLean's seven steps, Minto, and CRISP-DM. They give the thinking (a day-one answer, issue trees, pruning, heuristics first, synthesis), but nothing to verify what an agent produces.
- **Agent-era practices:** Anthropic's self-service analytics, its `data` plugin, Databricks' guidance and O'Reilly's playbook. They give the verification (data checks, reconciliation, provenance, reproducing the decisive checks), but no hypothesis-driven method and no answer-first synthesis.
- **None** adds explicit judgment about uncertainty and luck, or sizes the effort by diminishing returns.

## Decision

The `run-analysis` methodology combines four things:
- **The thinking.** Frame the decision, write a day-one answer and a driver tree that always has a branch for "the data is wrong", and prune explicitly.
- **The verification.**
  - Check the data before believing it.
  - Locate the change by its contribution to the total.
  - Test each hypothesis against its rivals, saying "associated with" rather than "causes" unless the design supports it.
  - Copy every figure from its logged query, with a provenance footer.
  - Re-run the decisive figures after an independent review.
- **The judgment.** Second-level thinking, a stated confidence for each conclusion, what is not known, and judging decisions by their process as well as their outcome.
- **The communication.** A pyramid with the answer first, a one-page memo for a decision, and slides with conclusion titles for a meeting.

It has three kinds of question (why, results, baseline and forecast) and three sizes (a quick answer, an analysis, a study), with fixed English file names. The rule of thumb: the simplest analysis that answers the question, stopping when the answer is good enough to decide.

`review-code` gains an analysis lens in its mode D.

## Alternatives considered

### Adopt Anthropic's `data` plugin as it is
Why not: it validates data well, but has no hypothesis-driven method, no driver tree, and no answer-first synthesis, and it says nothing about judgment.

### A consulting method alone, as in Minto or Conn and McLean
Why not: it is written for people, and has nothing to stop an agent from inventing figures or picking definitions silently.

### One full process for every question
Why not: it contradicts the lesson on diminishing returns that motivated the sizes, and quick questions would stop being asked.

## Consequences

- **Good:**
  - Answers hold up and are traceable.
  - Each conclusion says how sure it is.
  - Meetings get the answer first.
- **Bad:**
  - Analyses and studies cost more documentation than an answer typed in chat.
  - Confidence levels and pruning involve judgment, so they can be wrong.
  - Re-running the decisive figures costs compute.
- **Ties us to:** the provenance footer, the query log, and the fixed file names.

## How we will know it was wrong

Decisions made on these analyses turn out to rest on figures nobody can reproduce, or people stop asking for analyses because the process feels heavier than the question.
