# How existing methodologies resolve an issue

**Date:** 2026-12-21.

**Method.** A research subagent read the actual skill and command files through the GitHub API and the raw-file endpoint, plus the documentation pages, all consulted on 2026-12-21. These repositories change daily, so what follows reflects their `main` branch on that date.

**Legend:** [F] fact from the source · [I] interpretation.

## Sources

| Source | License | What was read |
|---|---|---|
| obra/superpowers | MIT | Several skills: `systematic-debugging`, `test-driven-development`, `verification-before-completion`, `writing-plans`, `executing-plans`, `using-git-worktrees`, `finishing-a-development-branch`, `requesting-code-review` and `receiving-code-review` |
| EveryInc/compound-engineering-plugin | MIT | The skills `ce-debug` (investigate, fix, hand-off), `ce-compound`, `ce-plan`, `ce-work`, `lfg` and `ce-worktree` |
| humanlayer, `apps/riptide-rpi-claude-plugin` | Apache-2.0 | The research, plan, implement, describe-PR and commit skills |
| anthropics/claude-plugins-official | Apache-2.0 | The plugins `feature-dev`, `commit-commands` and `code-review` |
| Claude Code documentation | Not open; ideas only | `best-practices`, `common-workflows` |
| GitHub Copilot cloud agent documentation | CC-BY-4.0 (`github/docs`) | Getting the best results, and reviewing Copilot's pull requests |
| OpenAI Codex documentation | Not verified | Best practices, and workflows |

## What each one does

- **superpowers**
  - [F] Debugging runs in four phases, and each one requires the previous one finished: root cause, pattern analysis against similar working code, a single hypothesis tested with one change, then the fix with a failing test.
  - [F] Its rules: no fix without root-cause investigation; no production code without a failing test first; no completion claim without fresh evidence.
  - [F] Three or more failed fixes signal an architecture problem.
  - [F] For regressions it asks for red-green: remove the fix and see the test fail.
  - [F] Its reviewer subagent gets hand-assembled context, never the session's history.
  - [F] Cleaning up a worktree never deletes uncommitted files without an answer from the person.
  - [F] It has no step that captures what was learned.
- **Compound Engineering**
  - [F] **Reproduction** means a named check that was seen failing with the user's exact symptom. Reading the code does not count.
  - [F] **Causal-chain gate:** no fix until the chain from trigger to symptom is explained, with file:line and no gaps. Hypotheses are ranked with at least one alternative and a prediction that could fail.
  - [F] **Decision point:** after the findings, the person chooses between fixing now, diagnosis only, or rethinking the design.
  - [F] **Sizing** is a decision criterion, not a size: "stated, done and verified in one pass with no decision the user would weigh". Authentication, payments, migrations and external contracts always take the heavier path.
  - [F] **Delivery:** the pull request links the existing issue, and leftovers go into the pull request, not only the session.
  - [F] **`ce-compound`** captures a lesson only when the fix corrected a wrong belief, in the cheapest form that prevents a repeat: a single owner, a check, a standard, or a note. One lesson per run.
- **HumanLayer research-plan-implement**
  - [F] Each phase ends with automatic verification, then waits for the person's manual check.
  - [F] Files are staged by explicit path.
  - [F] Its research step describes what exists and explicitly avoids root-cause analysis.
- **Anthropic's official plugins**
  - [F] `feature-dev` has seven phases, with mandatory clarifying questions and approval before implementation. It does not cover bugs.
  - [F] `code-review` runs four agents in parallel. Two check `CLAUDE.md` compliance and two look for bugs, and every finding is validated by another agent before it is reported.
- **Claude Code documentation**
  - [F] Write a failing test that reproduces the bug, then fix it.
  - [F] Give the agent a check that comes back pass or fail.
  - [F] Ask for evidence, not "all tests pass".
  - [F] Use a fresh-context reviewer that skips style.
  - [F] A `Stop` hook can keep the agent from finishing while a check fails.
- **GitHub Copilot.**
  - [F] A well-scoped issue has acceptance criteria and names the files involved.
  - [F] Ambiguous, critical or security work stays with people.
  - [F] The agent's approval does not count toward required reviews.
- **OpenAI Codex.**
  - [F] A prompt has a goal, context, constraints and a "done when".
  - [F] For a bug: reproduce locally first, make a minimal patch with a regression test, re-run the reproduction steps, and report the commands and their results.

## Comparison by step

| Step | superpowers | Compound | HumanLayer | Anthropic and docs | Copilot and Codex |
|---|---|---|---|---|---|
| Understand | Read errors, recent changes | The issue and all its comments; past tickets and PRs | Ticket, questions, descriptive research | Mandatory clarifying questions | The issue as the prompt; done-when |
| Reproduce | Consistently, or gather data | A named check seen failing | None | Give a repro command | Reproduce locally first |
| Root cause | Mandatory phases | Causal chain with file:line | Avoided | No guidance | No guidance |
| Research outside | No | No | No | No | No |
| Verify | Fresh evidence; red-green | Re-run the repro plus the suite | Automatic plus manual | Evidence; `Stop` hook | Re-run the repro |
| Review | Subagent with built context | `ce-code-review` | None | Validated findings | The agent cannot approve its own work |
| Learn | None | Counterfactual capture | Task artifacts | Hooks for fixed rules | Add rules after repeated mistakes |

## Gaps

[I] These are the gaps team-os fills, based on the comparison:
- **Outside research.** No methodology researches how others solved the same kind of problem. See [ADR 0015](../decisions/0015-research-with-judgment-as-a-shared-step.md).
- **A bug versus a business-rule change.** Only Compound mentions a fix that reverses a deliberate decision.
- **When a regression test is not possible.** No one gives a ladder of alternative evidence.
- **What to send when a bug does not reproduce.** There is no template for asking for the missing data.
- **A short record that the human reviewer reads** to audit the process. Everything else is written for the agent.
- **Lessons that feed the standard.** None turns a lesson into a warn-only rule of a governed standard.

## Not read

- superpowers: `subagent-driven-development`, `brainstorming`, and the helper files of `systematic-debugging`.
- Compound Engineering: `ce-code-review`, nor every reference file of `ce-work`.
- HumanLayer: its reference templates, which are not inside the plugin.
- The licenses of the Claude Code and OpenAI documentation pages could not be confirmed, so only ideas were taken from them.
