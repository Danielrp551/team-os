---
name: resolve-issue
description: Resolve a bug or a bounded change from report to a verified fix that a person can audit. The fix is reproduced, traced to its root cause, researched only when the case calls for it, made test-first, verified with evidence, reviewed independently and delivered as a pull request. Use when someone reports that something is broken or failing, or asks for a small, well-defined change.
when_to_use: >-
  Trigger phrases: "arregla este bug", "resuelve el ticket", "resuelve este issue",
  "no funciona", "está fallando", "sale un error en", "corrige", "cambia esto en la pantalla",
  "fix this bug", "resolve this issue", "this is broken", "it fails when", "small change".
license: MIT
---

# Resolve an issue

> Paths that start with `${CLAUDE_PLUGIN_ROOT}` are in this skill's plugin. If that name reached you as it is, it means the folder two levels above the one that holds this file.

Take a bug or a bounded change from the report to a merged, verified fix that a person can audit in a minute.

Three rules hold throughout:

1. **No fix without a reproduction and a root cause.** Reading the code and seeing the problem is a hypothesis, not a reproduction.
2. **No "done" without evidence:** a command and its output, a query and its result, or a screenshot. Check the diff, not the report of whoever made it, your own report included.
3. **The person decides** anything that changes how the product behaves, touches a risk surface, or reverses a decision made on purpose. Technical choices that change no behavior are made and then reported.

Talk to the person in their language. What you write into the repository follows the language its project declares.

The steps follow the shared working method: analyze, review, research, propose. Read `${CLAUDE_PLUGIN_ROOT}/standard/working-method.md` before your first issue in a session.

## Is this an issue?

It is an issue if it can be stated, done and verified in one pass, with no decision a person would want to weigh.

| If the fix… | Then |
|---|---|
| Changes a contract (an API, a data schema, an interface between systems), or needs a choice between real alternatives | It is not an issue. Stop and propose the `build-system` methodology |
| Touches a risk surface: security, money, production data, migrations | It is still an issue, but the person approves the short plan (step 5) before you implement it |
| Reverses a decision that was made on purpose | It is a decision, not a bug. Present it to the person in step 5 |

When in doubt, take the heavier path.

## Before you start

- [ ] **The request is recorded** verbatim, with who asked and when, and linked to its ticket. If there is no ticket, create one where the repository's team-os block says tickets live.
- [ ] **The acceptance criterion is written** before you touch anything: what will be true when this is resolved, and how it will be checked. If the issue has none, propose one and have the person confirm it. *(Human checkpoint 1.)*
- [ ] **You work in your own copy:** a worktree created from the canonical branch, never another session's checkout.
- [ ] **You know how this project verifies:** where tests may run (locally, in CI, or only in a real environment), as its standard declares. Never run what the project forbids.

## Steps

### Analyze

**1. Understand.** Read the whole issue with all its comments. Read the standard that applies: core, company and project, as the repository's team-os block lists them. Check whether another live session is working in the same area.
*Done when:* you can state the problem in one sentence, next to its acceptance criterion.

**2. Reproduce.** Build a named check that you have **seen fail with the exact symptom**: a failing test, a script, or a read-only measurement of the real system. The same check will later prove the fix.
*Done when:* there is output that shows the failure. If it does not reproduce, fix nothing: send the person a data request (`references/data-request.md`) and stop at a diagnosis.

### Review

**3. Root cause.** Trace the chain from the trigger to the symptom, with file and line and the evidence behind every link. Keep at least one alternative hypothesis, and a prediction that could turn out false. Look at the real data before concluding anything. If the chain leads into code that is not ours, checking whether it is a known bug of that dependency is part of this step. The method is in `references/causal-chain.md`.
*Done when:* the chain has no gaps.

### Research

**4. Research, with judgment.** Apply the research criterion of the working method. Decide whether this case needs research, and at which level from 0 to 3. Most local bugs need none: write the one line that says so. When it does need research, start with what we already have, then the dependency, then outside sources, including the domain sources the company instance declares.
*Done when:* there is a Research section with each finding, its source and date, and its decision (adopt, adapt or discard, with the reason). Or there is the one line that says why no research was needed.

### Propose

**5. Short plan.** Write five to ten lines: the cause, the fix, what does not change, the risks, and how it will be verified. Find every reader of the data or code you will change, in this repository and outside it. Write the plan into the pull request record (`references/pr-record.md`).

**Human checkpoint 2.** It applies only when the fix changes product behavior, touches a risk surface, or reverses a decision. Show the person the cause, the research and the plan together, and let them choose: fix now, diagnosis only, or rethink the design.
*Done when:* the plan is written, and approved if checkpoint 2 applied.

### Fix

**6. Test first, smallest fix.** Turn the reproduction into a regression test, preferring the existing test that already owns that behavior. Fix every site that has the same error, and nothing else. Stage files by explicit path, never with `git add -A`.
*Done when:* red-green holds. With the fix removed the test fails, and with the fix restored it passes. When a regression test is not possible, follow the evidence ladder (`references/evidence-ladder.md`).

**7. Verify with evidence.** Re-run the original reproduction, not only the new test, and also the verification the project declares. Check screens in a browser.
*Done when:* the evidence is attached to the pull request record, with its level on the ladder.

**8. Independent review.** Run `review-code` in mode A, before your own pull request, at the level its risk table gives. The reviewer receives the diff, the acceptance criterion and the applicable standard, but never this session. Fix the blocking findings and record what was done with each one.
*Done when:* no blocking finding is open.

### Deliver

**9. Integrate.** Open the pull request with its record and a link to the ticket. Before integrating, refresh the remote and check the current hashes, so you overwrite no other session's work. The author never approves their own change: a person merges it. Anything left unresolved goes into the pull request or the ticket, never only into the session.
*Done when:* a person has merged it.

**10. Deploy and verify the real state**, if the change ships. Deploy to production only with the person's explicit authorization for this change. Check what is actually serving, not the exit code of the deploy, and measure again against the acceptance criterion.
*Human checkpoint 3 covers both the merge and this authorization.*
*Done when:* the measurement after the fix meets the criterion.

**11. Close and learn.** Update the ticket in the same change. Clean up the worktree without deleting anything that was never committed. Then ask one question: did this issue correct a belief that was wrong? If it did, record one lesson in the cheapest form that prevents a repeat:
- an automatic check;
- a warn-only rule, proposed through the amend-the-standard flow;
- or a note in the company brain, if one is installed.

If the issue went as expected, record nothing.
*Done when:* the ticket is current and, where it applies, the lesson is recorded.

## When to stop

| Situation | What to do |
|---|---|
| A fix fails twice | Find the cause before a third attempt. Treat the failed hypothesis as wrong, and do not try variants of it |
| Three fixes have failed | Stop. Tell the person that the approach itself may be wrong, and why |
| It does not reproduce | Stay at diagnosis and send the data request |
| No regression test is possible | Use the evidence ladder, and state which level you reached |
| The fix turns out to change a contract | Stop and propose the `build-system` methodology |

## Known traps

| What happens | What to do |
|---|---|
| The symptom gets fixed, not the cause | Close the causal chain first (step 3) |
| A deploy succeeds but still runs the old behavior | Verify the real state, not the exit code (step 10) |
| The check runs through a path real users never take, such as a simulator | Reproduce and verify through the real entry point |
| Data changes, and something else that reads it breaks | List every reader in the short plan (step 5) |
| Work happens in another session's copy, or `git add -A` sweeps up someone else's work | Use your own worktree, and stage by path |
| A diagnosis is made without looking at the data | Open the real data before concluding |
| A heavy test run happens where the project forbids it | Follow the project's verification policy (before you start) |

## What it produces

- A pull request with its record: reproduction, cause, research, fix, evidence and its level, risks, and pending items.
- A regression test, or a check anyone can re-run.
- The ticket, updated.
- At most one lesson.

## How to tell the whole run went right

- The acceptance criterion holds in the real system, and the evidence shows it.
- The reproduction fails without the fix and passes with it.
- No critical review finding is open.
- A person merged the change.
- The ticket says all of this.

## Sources

The ideas come from these projects. No text was copied from any of them:
- obra/superpowers (MIT): systematic debugging, test-first, verification before completion.
- EveryInc/compound-engineering-plugin (MIT): reproduction as a check you saw fail, the causal-chain gate, and capturing a lesson only when a belief was wrong.
- humanlayer (Apache-2.0): staging by explicit path, and checkpoints between phases.
- anthropics/claude-plugins-official (Apache-2.0): reviewers that validate their findings.
- The GitHub Copilot and OpenAI Codex documentation: acceptance criteria up front, and an author that never approves their own change.
- The Claude Code documentation: asking for evidence, and a fresh-context reviewer.
- The practices of real engineering teams.

The comparison is at `docs/research/2026-12-21-issue-resolution-prior-art.md` in the team-os repository.
