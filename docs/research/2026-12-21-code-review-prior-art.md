# How code review is done with agents, and what to reuse

**Date:** 2026-12-21.

**Method.**
- A research subagent read the documentation, the plugin and skill files, the Cloudflare and Anthropic posts, Google's review guide, and the papers: Sadowski et al. in full, the others through their arXiv abstracts. Everything was consulted on 2026-12-21.
- The availability and `REVIEW.md` behavior of Claude Code's local review were checked directly in its documentation.

**Legend:** [F] fact from the source · [I] interpretation.

## Sources

| Source | License | What it contributes |
|---|---|---|
| Claude Code: `/code-review`, managed Code Review, `REVIEW.md`, `/security-review` | Documentation, not open | The correctness lens to reuse, and calibration through `REVIEW.md` |
| anthropics/claude-plugins-official: `code-review`, `pr-review-toolkit`, `security-guidance` | Apache-2.0 | Validation of each finding, a list of what not to report, and topic agents |
| anthropics/claude-code-security-review | MIT | Its security prompt: report only above 80% confidence, a long list of exclusions, and a filter per finding |
| obra/superpowers: `requesting-code-review`, `receiving-code-review` | MIT | A reviewer without the session's history, scoped re-review, and no performative agreement |
| EveryInc/compound-engineering-plugin: `ce-code-review`, `ce-resolve-pr-feedback` | MIT | Quote-the-line, discrete confidence anchors, an independent validator, and per-item verdicts |
| Cloudflare, "AI code review" | Not declared | Risk and size tiers, a coordinator that filters, break glass, and cost figures |
| Anthropic, "How Anthropic secures its AI-native SDLC" (2026-07-21) | Not declared | Narrow reviewers, a demonstration required per finding, shadow mode |
| Google engineering practices | CC-BY 3.0 | The approval bar of code health, labelled comments, and review speed |
| Sadowski et al., ICSE-SEIP 2018; arXiv 2412.18531, 2501.15134, 2508.18771, 2604.24450 | Papers | Evidence on review value, and on noise from LLM reviewers |

## What each one does

- **Claude Code `/code-review`, local**
  - [F] It works on any plan, and spends from the plan's usage.
  - [F] It runs as a background subagent with its own context.
  - [F] Effort runs from `low` to `max`, plus `ultra`, which runs in the cloud and is billed separately.
  - [F] It reports correctness bugs and, from `medium`, `CLAUDE.md` violations. On recent models it hides nits and pre-existing bugs, unless they are security issues or `REVIEW.md` violations.
  - [F] `--comment` posts on the pull request and `--fix` applies the findings. By default it only reports.
  - [F] It follows the root `REVIEW.md` from the default branch, as of the last fetch, from v2.1.333.
- **Claude Code managed Code Review** (Team and Enterprise, on GitHub)
  - [F] It finds, verifies against the code, deduplicates and posts, and it does not approve or block by itself.
  - [F] It reads `REVIEW.md` from the base or default branch, never from the pull request.
  - [F] It honors severity lowering, path exclusions and nit caps only on a protected default branch.
- **The `code-review` plugin**
  - [F] Two agents check `CLAUDE.md` compliance and two look for bugs, and each finding is validated by another subagent.
  - [F] It does not report pre-existing issues, pedantry, what a linter catches, or general quality.
- **`pr-review-toolkit`.** [F] Topic agents for silent failures, tests, comments and type design, at a confidence threshold of 80. It has no independent validation.
- **superpowers**
  - [F] The reviewer gets the commit range, the description and the plan, never the session's history.
  - [F] It treats the implementer's report as unverified.
  - [F] Re-review is limited to the previous findings and the fix.
  - [F] Receiving review means verifying each comment against the code, asking about everything unclear first, and never agreeing by reflex.
- **Compound Engineering**
  - [F] Lenses are chosen by the diff, and confidence anchors are discrete. A finding needs the literal line with `file:line`.
  - [F] An independent validator answers confirmed, rejected or unresolved, and lack of disproof never counts as confirmation.
  - [F] Pre-existing issues are kept apart. Received comments get per-item verdicts, and patching stops after two rounds.
- **Cloudflare**
  - [F] Up to seven specialists and a coordinator that filters out speculation, nits and false positives.
  - [F] Tiers: trivial (two agents), lite (four) and full (seven or more).
  - [F] A "break glass" comment forces approval. It was used on 0.6% of merge requests.
  - [F] 131,246 runs, with a median cost of USD 0.98 per review. It declares that it is not a replacement for human review.
- **Anthropic SDLC**
  - [F] Narrow reviewers, each required to write a demonstration that its finding is valid. Pull requests with substantive comments rose from 16% to 54%.
  - [F] New reviewers start in shadow mode.
- **Google**
  - [F] Approve when the change definitely improves the overall health of the code, even if it is not perfect.
  - [F] Label comment weight: Nit, Optional, FYI.
  - [F] Respond within one working day.
- **Evidence**
  - [F] At Google, the median change is 24 lines, and over 80% of changes need at most one iteration. Review's founding purpose was comprehensibility, more than finding bugs.
  - [F] For LLM reviewers:
    - one deployment saw 73.8% of comments resolved, while pull requests took longer to close;
    - another reported 75% precision;
    - across 16 tools, concise comments with a code snippet led to more changes;
    - more bot comments are associated with lower average quality.

## Gaps

[I] The gaps that team-os fills:
- Reviewing against **acceptance criteria with IDs** and against **a standard's rule ids**.
- **One finding format** for human and bot reviewers.
- **An explicit noise budget,** with a nit cap and "no findings" as a valid answer.
- **A protocol for received comments that escalates to a person.**
- None of the sources **measures review usefulness** beyond workflow events. This stays open.

## Not read

- The internal prompts of the built-in `/code-review` and `/security-review`. For the second, its open repository was used, assuming it matches the built-in.
- The full papers, apart from Sadowski et al.
- The prompt of Spotify's judge, which is an image.
- Copilot's character limits.
