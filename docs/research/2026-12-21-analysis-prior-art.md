# How to analyze a business question with data and judgment

**Date:** 2026-12-21.

**Method.** The maintainer shared three materials that shaped how his teams analyze:
- Barbara Minto's pyramid diagram;
- Howard Marks's *The Most Important Thing Illuminated*;
- the essay "The Diminishing Returns of Complexity" from Macro Notes (2026-06-29).

A research subagent then read the publishers' pages, official excerpts and the agent-era guides, all consulted on 2026-12-21. Most web pages went through a summarizing fetch. Only these were read raw: the Conn and McLean excerpt, the Kohavi excerpt, the CRISP-DM guide, and *Machine Learning Yearning*.

**Legend:** [F] fact from the source · [I] interpretation.

## The maintainer's materials

- **Minto's pyramid**
  - [F] The conclusion sits at the top.
  - [F] The level below answers "why?", and each conclusion there is backed by supporting ideas that answer "how so?".
- **Macro Notes, "The Diminishing Returns of Complexity"** (2026-06-29), on Joseph Tainter, *The Collapse of Complex Societies* (1988)
  - [F] Added complexity yields positive returns up to a peak. Past it, each new layer is pure cost.
  - [F] The essay states its thesis in one line up front.
  - [F] It measures the phenomenon with an "honest instrument": the silver content of a coin.
  - [F] It says plainly where popular tellings outrun the evidence.
  - [I] For analysis: the simplest analysis that answers the question, stopping when the answer is good enough to decide.
- **Howard Marks, *The Most Important Thing Illuminated*** (Columbia Business School Publishing, 2013)
  - [F] The chapter list, verified with the publisher, includes:
    - second-level thinking;
    - understanding, recognizing and controlling risk;
    - being attentive to cycles;
    - knowing what you don't know;
    - having a sense of where we stand;
    - appreciating the role of luck;
    - avoiding pitfalls.
  - [I] Applied to analysis: question the obvious explanation, state confidence and what is unknown, separate signal from noise, and judge decisions by their process.

## Problem-solving methods

- **Conn and McLean, *Bulletproof Problem Solving*** (Wiley, 2018)
  - [F] An iterative seven-step cycle: define the problem, disaggregate, prioritize and prune, plan the work, analyze, synthesize, communicate.
  - [F] Always have a day-one answer.
  - [F] Logic trees are the main tool, and disaggregating is the most important step.
  - [F] "We always start with simple estimates and heuristics or rules of thumb."
  - [F] A problem is not done until it is synthesized into a story that moves someone to act.
- **Minto, *The Pyramid Principle*** (first published 1985, per secondary sources).
  - [F] Answer first, and situation, complication, question and answer to open.
  - [F] Vertical logic: each level answers the question raised by the one above.
  - [F] Horizontal logic: deductive or inductive.
  - [F] These details come from secondary summaries, not from the book.
- **CRISP-DM 1.0** (2000)
  - [F] Six phases, and "the sequence is not strict".
  - [F] Business understanding comes first: objectives, business success criteria, and the translation into analysis goals.
  - [F] Evaluation checks the results against the business success criteria.

## Data practice

- **Kohavi, Tang and Xu, *Trustworthy Online Controlled Experiments*** (Cambridge, 2020)
  - [F] A surprisingly good number usually signals a bug, and must be suspected first.
  - [F] Chapter 3 covers Twyman's law and trustworthiness.
  - [F] Crook et al. (KDD 2009) list pitfalls, including Simpson's paradox.
- **Sequoia's series on analyzing metric changes.** [F] Pick two comparison points and list the hypotheses. Then rule out, in order: data quality, product changes, behavior changes (seasonality is often the largest), and mix shift.
- **LinkedIn's ThirdEye** (2020)
  - [F] Compare against a baseline window.
  - [F] Rank dimensions by their contribution to the change, not by their own percentage change.
  - [F] Ratio metrics need an additive metric to compute contributions.
- **Price, volume and mix.** [F] One consulting white paper (FTI, 2024). Split a revenue change into price, volume and mix, computed at a fine grain so the mix does not hide inside the price.
- **Cohorts** (Stripe, Amplitude). [F] Averages hide cohorts that churn faster. Keep cohort definitions consistent, and do not read a cohort's correlation with a launch as its cause.

## Models

- **Andrew Ng, *Machine Learning Yearning*** (draft, 2018)
  - [F] A single evaluation metric, plus satisficing metrics.
  - [F] Error analysis by inspecting and categorizing errors.
  - [F] Compare against the best achievable error rate.
- **O'Reilly, "The Agentic Data Science Playbook"** (2026-09-30)
  - [F] A brief that states the decision.
  - [F] Executable artifacts rather than confident paragraphs.
  - [F] An independent review that reproduces the decisive checks.
  - [F] A temporal holdout, and read-only credentials.
  - [F] It reports a case where F1 dropped from 0.87 to 0.70 once the evaluation was split by time and a leaking feature was removed.

## Analysis with agents

- **Anthropic, "How Anthropic enables self-service data analytics with Claude"** (2026-06-03)
  - [F] Accuracy is a problem of context and verification.
  - [F] A semantic layer, plus a skill with a senior analyst's runbook.
  - [F] Offline evaluations in CI, and adversarial review.
  - [F] A provenance footer on each answer.
  - [F] People own the metric definitions.
  - [F] Skills raised accuracy from about 21% to over 95%, and it decays without maintenance.
- **`anthropics/knowledge-work-plugins`, the `data` plugin** (license not verified; ideas only)
  - [F] Its analysis steps: understand the question, gather the data, analyze, validate before presenting, then present the key finding first.
  - [F] Its validations: row counts, nulls, magnitude, trend continuity, subtotals that add up, freshness, denominators, date alignment and joins.
  - [F] Its red flags: changes over 50%, round numbers, 0% or 100%, and results that confirm the hypothesis perfectly. It also asks who is not in the data.
  - [F] It does not impose hypotheses, driver trees or an answer-first method.
- **Databricks, data analysis best practices for the AI era** (2026)
  - [F] Frame the decision, population, window, baseline, and what result would change the plan.
  - [F] Reconcile with a certified figure, and test segments and alternative methods.
  - [F] Asking the AI whether it is sure is not validation.

## Communication

- **Zelazny, *Say It With Charts*** (secondary summaries). [F] Decide the message first, then the kind of comparison (component, item, time series, frequency distribution, correlation), then the chart.
- **Knaflic, *Storytelling with Data*** (Wiley, 2015; secondary summaries). [F] Context first, remove clutter, focus attention, and state the "big idea" as one complete sentence.

## Gaps

[I] What none of the sources combines:
- **The thinking:** hypotheses, trees and pruning.
- **The verification of agent work:** checks, provenance and reproducing the decisive figures.
- **Explicit judgment** about confidence and luck.
- **Answer-first communication.**
- **An effort sized** by diminishing returns.

## Not verified

- Minto's text, from the book itself.
- Conn and McLean beyond chapter 1.
- Marks's text: only the chapter list was checked.
- The exact wording of Twyman's law in Kohavi's chapter 3.
- Zelazny and Knaflic beyond summaries.
- A primary source for the convention that a slide title states its conclusion.
- An OpenAI guide on analysis with agents (none found).
