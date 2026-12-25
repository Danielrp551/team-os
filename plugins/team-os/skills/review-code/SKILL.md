---
name: review-code
description: Review a code change, a pull request, a spec or a plan with fresh eyes, or answer the review comments a pull request received. Reuses Claude Code's built-in /code-review for correctness bugs, and adds a conformance review against the acceptance criteria, the engineering standard and its tests, risk lenses scaled to the change, and an independent validation of every finding before it is reported. Use before opening your own pull request, when asked to review someone's pull request, or when review comments arrive.
when_to_use: >-
  Trigger phrases: "revisa este PR", "revisa el código", "revisión de código", "dame una segunda opinión",
  "qué le falta a este cambio", "responde los comentarios del PR", "revisa la spec", "revisa el plan",
  "review this PR", "code review", "address the review comments", "review the spec".
license: MIT
---

# Review code

> Paths that start with `${CLAUDE_PLUGIN_ROOT}` are in this skill's plugin. If that name reached you as it is, it means the folder two levels above the one that holds this file.

Find the problems that matter in a change before it merges, report only what can be shown, and leave the decision to a person.

Four rules hold throughout:

1. **The reviewer never sees the session's history.** It gets the diff, the intent and the rules, and nothing else. It treats the implementer's report as claims to verify.
2. **A finding is something you can show:** the file, the line, the literal code, and the concrete scenario that fails. "Nothing found" is a valid result. A reviewer asked to find problems will always find *something*, so reporting only what can be shown is what keeps the review useful.
3. **No finding is reported before it is validated** by a second, independent reader. "Could not disprove it" does not count as confirmed.
4. **The review never approves, merges or posts.** A person merges. Findings are posted on a pull request only when the person explicitly asks.

Talk to the person in their language. The report goes in the language the project declares for pull requests.

## Four modes

| Mode | When | Who starts it |
|---|---|---|
| **A. Before your own pull request** | Step 8 of `resolve-issue`, step 9 of `build-system` | The methodology |
| **B. Someone else's pull request** | "Review this PR" | A person |
| **C. Answer review comments** | A person or a bot commented on your pull request | The methodology |
| **D. A spec, a plan or an analysis** | Steps 5 and 7 of `build-system`, and step 8 of `run-analysis` | The methodology |

Modes A and B follow the steps below. Mode C is in `references/receiving.md`, and mode D in `references/spec-and-plan.md`.

## Choose the level by risk

| Level | When | What runs |
|---|---|---|
| **Trivial** | Up to about 10 changed lines with no risk surface, or only documentation or configuration | The built-in `/code-review` at `low` or `medium` |
| **Normal** | The default | `/code-review` at `medium` or `high`, plus the team-os conformance review |
| **Sensitive** | It touches security, money, production data, migrations, contracts or concurrency, or the change is large | Everything in Normal, plus `/security-review` when security is involved, plus the risk lens that applies (data and migrations, or contracts and concurrency). Also a **required human review** by someone who knows the area |

Do not use the `max` or `ultra` levels of `/code-review` unless the person asks for them: they cost far more, and `ultra` is billed separately. Every review spends from the plan's usage, so the level should match the risk.

## Steps (modes A and B)

**1. Gather the context the reviewer will get.**
- The diff, with its base and head commits.
- The intent: the issue or the acceptance criteria with their IDs, and the pull request record.
- The rules of the standard that apply, at all three levels (core, company and project), as the repository's team-os block lists them, plus the repository's `REVIEW.md`.

Do not pass the session's history, your reasoning, or your conclusions.
*Done when:* you can hand all of it over without explaining anything orally.

**2. Run the correctness lens: the built-in `/code-review`,** at the level the table gives. It finds correctness bugs and, from `medium` up, violations of `CLAUDE.md`. It follows the root `REVIEW.md` of the default branch. Use it as it is; do not rebuild it. Never add `--comment` or `--fix` unless the person asked for that.
*Done when:* its findings are in hand.

**3. Run the team-os lenses** with the `reviewer` subagent, one call per lens, in parallel:
- **Conformance** (Normal and Sensitive):
  - each acceptance criterion: met, missing, misunderstood, or not verifiable from the diff;
  - behavior that nobody asked for;
  - each applicable rule of the standard, cited by its id;
  - every criterion covered by a test;
  - evidence present for what the record claims.
- **Risk lens** (Sensitive): data and migrations (additive changes, readers, locks, backfills), or contracts and concurrency (idempotency, transactions around network calls, retries, ordering).
- **Security:** the built-in `/security-review`, when the change touches security.

Give each `reviewer` call:
- the lens;
- the context from step 1;
- the path to the finding rules, `${CLAUDE_PLUGIN_ROOT}/skills/review-code/references/finding-rules.md`.
*Done when:* every lens has reported, even if it reports nothing.

**4. Validate every finding.** Send each finding, alone, to the `validator` subagent with the code it points at. It answers `confirmed`, `rejected` or `unresolved`.
- Only confirmed findings are reported as findings.
- Unresolved ones go to "Doubts" for a person.
- Rejected ones are dropped, and do not come back as risks.

*Done when:* no finding in the report lacks a validation.

**5. Write the report** in the format of `references/report.md`:
- the findings table and the criteria table;
- pre-existing bugs and nits in separate sections, at most five nits;
- the doubts;
- the verdict: ready, ready with fixes, or not ready.

The approval bar is whether the change **improves the health of the code**, not whether it is perfect.
*Done when:* the report is complete.

**6. Act on it, by mode.**
- **Mode A.** Fix every blocking finding with its test, then fill the "What was done" column for each finding: fixed, recorded for later with a reason, or declined with a reason. Re-review only the previous findings and the diff of the fixes. Anything new that appears outside them is a non-blocking observation.
- **Mode B.** Give the report to the person. Post it on the pull request only if they ask, and then with `--comment` or one comment per finding.
- **Sensitive level.** Tell the person that a human review by someone who knows the area is required before merging.

*Done when:* every finding has its action, and the person has the report.

## Learn from repeated findings

When the same kind of finding appears a second time, prevent it in the cheapest form:
- a line in the repository's `REVIEW.md`;
- a check or a linter rule;
- or a warn-only rule of the standard, proposed through the amend-the-standard flow.

A new team-os lens starts in shadow mode: it reports but never blocks, until its precision is known.

## When to stop

| Situation | What to do |
|---|---|
| The diff is too large to review well | Ask for it to be split, and review the parts |
| The intent is missing (no issue, no criteria) | Review only correctness, and say that conformance could not be reviewed |
| A finding points at code outside the change | Report it as pre-existing, never as a blocker of this change |
| Two rounds of fixes on the same block keep failing | Stop patching, and rethink the block with the person |

## What it produces

- A report with validated findings, a verdict per criterion, the doubts, and an overall verdict.
- For mode A, the "What was done" column filled in.

## Sources

The ideas come from these projects and documents. No text was copied from any of them:
- Claude Code: the built-in `/code-review`, `REVIEW.md`, and the best-practices guide's reviewer that skips style.
- anthropics/claude-plugins-official (Apache-2.0): the `code-review` plugin's validation of findings, and `pr-review-toolkit`.
- obra/superpowers (MIT): a reviewer without the session's history; scoped re-review; receiving review without performative agreement.
- EveryInc/compound-engineering-plugin (MIT): quote-the-line; validation where "not disproved" is not "confirmed"; per-item verdicts on received comments.
- Cloudflare: levels by risk and size; what not to report.
- Anthropic: a demonstration required for each finding, and shadow mode for new reviewers.
- Google engineering practices (CC-BY 3.0): the approval bar of code health, and labelled comments.
- The practices of real engineering teams.

The comparison is at `docs/research/2026-12-21-code-review-prior-art.md` in the team-os repository.
