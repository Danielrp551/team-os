---
name: run-analysis
description: Answer a business question with data and judgment, and communicate it answer-first. Covers why a metric changed or a target was missed, how a model, pilot or experiment performed, and what a baseline and forecast should be. Frames the decision, writes a day-one answer and a driver tree, checks the data before believing it, locates and tests the explanation against its rivals, researches with judgment, and synthesizes a pyramid with stated confidence. Use when someone asks why something happened, whether a change in a number is normal, which of two figures that disagree is right, how something performed, or what a number should be.
when_to_use: >-
  Trigger phrases: "por qué cayó", "por qué se van", "por qué no llegamos", "analiza los resultados",
  "analiza el modelo", "cuánto debería ser", "hazme un análisis", "qué pasó con", "explica esta caída",
  "es normal que haya bajado", "los números no coinciden", "cuál de los dos está bien",
  "why did it drop", "analyze the results", "what happened to", "root cause of the metric", "baseline and forecast", "is this drop normal", "the numbers don't match".
license: MIT
---

# Run an analysis

> Paths that start with `${CLAUDE_PLUGIN_ROOT}` are in this skill's plugin. If that name reached you as it is, it means the folder two levels above the one that holds this file.

Answer a question with data that holds up, judgment that says how sure it is, and a story a person can act on.

Five rules hold throughout:

1. **The answer comes first,** in the document and in the meeting. Everything below it exists to support it.
2. **Every figure comes from a query, and is copied from its output.** Never type a figure by hand. Each one keeps its source, its cut-off date and its definition.
3. **Doubt a figure that looks too good or too strange.** Look for the error before you celebrate or alarm anyone.
4. **Say how sure you are.** Each conclusion carries its confidence, and the document says what is not known.
5. **The simplest analysis that answers the question wins.** Stop when the answer is good enough for the decision. Complexity beyond that point is pure cost.

Talk to the person in their language. Documents follow the language the company declares. The steps follow the shared working method in `${CLAUDE_PLUGIN_ROOT}/standard/working-method.md`.

## Three kinds of question

| Kind | Examples | Its core |
|---|---|---|
| **Why** | Why volume dropped in a month; why one kind of customer leaves; whether a change is normal or something broke | Decompose the metric, and locate where the change concentrates |
| **Results** | How a model, a pilot or an experiment performed; actual against forecast; which of two figures that disagree is right | Compare against the baseline, find error by segment, and reconcile actual with expected |
| **Baseline and forecast** | What a target should be | The measured series, the current regime, and an uncertainty band |

## Three sizes

| Size | When | What it leaves |
|---|---|---|
| **Quick answer** | One bounded question, one or a few queries | The answer, the query, and its caveat |
| **Analysis** | Someone will decide with it | One document, answer first (`${CLAUDE_PLUGIN_ROOT}/templates/documents/analysis/analysis.md`) |
| **Study** | It goes to a meeting, or it sets a target | A folder (`${CLAUDE_PLUGIN_ROOT}/templates/documents/analysis/study/`): `README.md`, `01-context-and-data.md`, `02-research.md`, `03-findings.md`, and `queries/` |

Start with the lightest size, and move up only when the question needs it. Analyses live where the repository's team-os block says.

## Steps

### Analyze

**1. Frame.** Write down:
- the question, verbatim;
- who will decide what with the answer. Ask the person: "what would you do differently depending on the result?";
- the population, the time window, the comparison point, and the definition of every metric;
- the kind and the size.

The people who own a metric own its definition. Do not invent one: if no definition exists, propose one and have it confirmed.
*Human checkpoint 1, except for a quick answer:* the person confirms the frame and the definitions.
*Done when:* the frame is confirmed.

**2. Day-one answer and tree.** Before you query anything, write down your hypotheses: the best answer you would give today. Then build a driver tree whose branches neither overlap nor leave gaps, and give it a branch for "the data is wrong". Prune it explicitly, and write down which branches you will not explore and why. See `references/framing-and-tree.md`.
*Done when:* the hypotheses, the tree and the pruning are written.

### Review

**3. Check the data before believing it.** Go through `references/data-checks.md`:
- the authoritative source;
- freshness and lag;
- changes to definitions;
- row counts, nulls, duplicates and joins (a round number of rows is probably a truncated result);
- a reconciliation with a known figure;
- who is not in the data;
- calendar effects.

*Done when:* every check passed, or the problem it found is stated.

**4. Locate and decompose.**
- **Compare against the right baseline:** the same period, the current regime, and the band of normal variation. Is the change outside the noise?
- **Find where it concentrates,** by contribution to the total, not only by percentage.
- **Split price, volume and mix.** Use cohorts with consistent definitions.
- **For results,** follow `references/model-results.md`.

*Done when:* you can say where the change lives, and how much of the total each part explains.

**5. Test the hypotheses against their rivals.** Think at the second level: what is the obvious explanation, and why might it be wrong? Check:
- Simpson's paradox and selection bias;
- multiple comparisons (searching segments until one "explains" the change);
- the difference between "associated with" and "causes". Say "causes" only when the design supports it: an experiment, a stratified comparison, or a holdout.

Log every query with its output.
*Done when:* each surviving explanation has evidence, and each discarded one has its reason.

### Research

**6. Research, with judgment.** Apply the working method's criterion. How do others define, measure and explain this? What are the benchmarks? What do the domain sources the instance declares say?
*Done when:* the research section exists, or the one line that says why none was needed.

### Propose

**7. Synthesize a pyramid,** following `references/pyramid-and-communication.md`:
- the answer at the top;
- below it, two to four key lines that do not overlap and leave no gap, each with its confidence and why;
- below each line, the evidence.

Then add what is not known, what would change the conclusion, the recommendation, and the decisions left open. Stop here if the answer is good enough for the decision.
*Done when:* the pyramid stands, and every figure in it traces to a logged query.

**8. Independent review.** Run `review-code` in mode D with the analysis lens. Give the reviewer the document and the query log, never the session. A fresh reader checks that every figure traces to a query, that the logic holds, that the rival explanations were considered, and that causal language is justified. Then re-run the decisive figures yourself from the query log. Asking an AI "are you sure?" does not count as validation.
*Done when:* no blocking finding is open, and the decisive figures reproduce.

### Communicate

**9. Communicate, answer first.** Open with situation, complication, question and answer.
- **For a decision:** a one-page memo.
- **For a meeting:** slides. One message per slide, a title that states the conclusion, and a chart chosen by what it compares. The definitions and the method go in an appendix.

Every figure carries a footer with its source, cut-off date and definition. Deliverables stay as local files unless the person asks for something else.
*Human checkpoint 2:* the person reviews the answer, the confidence and the recommendation before they are presented. The decisions remain theirs.
*Done when:* the person has approved what will be presented.

**10. Close and learn.**
- Record the anchor figures with their date, and keep the queries.
- When the analysis led to a decision, check later whether it worked. Judge the process, not only the outcome: luck plays a part in both directions.
- Add any new measurement trap to the instance's list of domain traps, or propose it as a warn-only rule.

*Done when:* the anchor figures and the queries are saved.

## Data rules

- **Read-only access.** Use compute as the company instance's policy says.
- **No personal data in documents, slides or the repository:** aggregates only. When individual cases must be inspected, a subagent inspects them and returns patterns and counts, never the records.
- **Figures are copied from query output,** never typed or rounded by hand without saying so.

## When to stop

| Situation | What to do |
|---|---|
| The answer is good enough for the decision | Stop, even if more could be analyzed |
| A figure looks too good, too bad or too round | Treat it as an error until the data checks clear it |
| The data cannot answer the question | Say so, and say what data or experiment would |
| The analysis keeps growing beyond its size | Stop and ask whether the decision needs it |
| The question turns into building something | Propose `build-system` or `resolve-issue` |

## Known traps

| Trap | What to do |
|---|---|
| A data error read as a business change | Rule out the data branch first (step 3) |
| The wrong baseline, or ignoring seasonality and the calendar | Compare like with like (step 4) |
| Looking at the size of a change rather than its contribution | Decompose by contribution (step 4) |
| An average that hides a change in one segment | Segment it, and check Simpson's paradox |
| A metric so intermittent that it measures noise | Use a sustained definition, and state it |
| Averaging across a regime change | Use only the current regime, with a wider band |
| Reading raw what requires strata | Stratify before comparing groups |
| Testing segments until one "explains" the change | Write the hypotheses first, and count the tests |
| The agent picks a definition silently | Every definition is written and confirmed (step 1) |
| A result that confirms the hypothesis perfectly | Look harder for the error |
| An analysis more complex than the question | Stop when the decision can be made |

## What it produces

- **A quick answer:** the answer, the query, and the caveat.
- **An analysis or a study:** the documents, the query log, the anchor figures, and, for a meeting, the slides.

## Sources

The ideas come from these works. No text was copied from any of them:
- Barbara Minto, *The Pyramid Principle* (answer first, the vertical and horizontal logic of the pyramid).
- Charles Conn and Robert McLean, *Bulletproof Problem Solving* (Wiley, 2018): the day-one answer, disaggregating into trees, pruning, heuristics before heavy analysis, synthesis and communication.
- Howard Marks, *The Most Important Thing Illuminated* (Columbia Business School Publishing, 2013): second-level thinking, knowing what you don't know, the role of luck. Applying them to analysis is team-os's reading.
- Joseph Tainter, *The Collapse of Complex Societies* (1988), as retold by Macro Notes, "The Diminishing Returns of Complexity" (2026-06-29): complexity pays only up to a point.
- Kohavi, Tang and Xu, *Trustworthy Online Controlled Experiments* (Cambridge University Press, 2020), and Crook et al., "Seven Pitfalls" (KDD 2009).
- CRISP-DM 1.0; Andrew Ng, *Machine Learning Yearning*.
- The metric-change practice of Sequoia's data science series and LinkedIn's ThirdEye.
- Anthropic's self-service analytics practice (2026-06-03), the `data` plugin of `anthropics/knowledge-work-plugins`, Databricks' best practices for analysis in the AI era, and O'Reilly's agentic data science playbook (2026-09-30).
- Gene Zelazny, *Say It With Charts*; Cole Nussbaumer Knaflic, *Storytelling with Data*.
- The practices of real analytics teams.

The comparison is at `docs/research/2026-12-21-analysis-prior-art.md` in the team-os repository.
