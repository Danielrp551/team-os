# A session is stopped before an action the standard forbids

> Opened 2026-12-21 by the maintainer, because seven rules and two decisions depend on stopping an action during a session, and today only review covers them.
> Size: 2 · Appetite: at most 8 hours of work, counted in §6 from the approval of the frame; the three warnings (TO-TST-8, TO-WRK-1, TO-WRK-5) only if they fit · Working copy: the main clone, one branch per phase.

## §0. What you need to know

- **The request.** «okey procede» (the maintainer, 2026-12-21), answering the proposal to open the hooks initiative after the validator. The runtime is settled: [ADR 0028](../../decisions/0028-write-hooks-as-a-mod-and-the-validator-in-node-with-one-shared-reader.md), a Claude Code mod that reuses the validator's reader and fails closed.
- **The problem.** Some actions cannot be undone once they happen: a force push to a shared branch, a production command, a commit that skipped its hooks. pre-commit and CI arrive after the fact, and review arrives later still. Seven rules name a hook as their guard, and two decisions promise one, but none exists:
  - TO-GIT-2, TO-GIT-4 and TO-GIT-5: staging by path, no rewrite of a shared branch, no skipped hooks;
  - TO-WRK-6 and [ADR 0020](../../decisions/0020-a-person-leads-incidents-and-authorizes-every-production-action.md): production only with authorization, using the commands the company's runbook declares;
  - [ADR 0027](../../decisions/0027-amend-the-standard-through-one-classified-recorded-flow.md): an edit to the standard asks first, and points to `amend-standard`;
  - [ADR 0012](../../decisions/0012-distribute-through-a-company-marketplace.md): a credential guard that acts in every project;
  - TO-TST-8, TO-WRK-1 and TO-WRK-5: warnings for a masked exit status, an edit outside the session's own copy, and finishing without evidence.
- **Who it is for.** Every person of an adopting company who works with Claude Code, including those who never write code, and the maintainer of the core.
- **The success criterion** (written before measuring):
  1. **Every guard above exists in the mod**, and in a real Claude Code session it acts on both shell tools, Bash and PowerShell: each seeded command is refused, asked or warned under its rule id.
  2. **No safe command is refused.** Replaying the shell commands of this repository's own sessions through the guards refuses none that is safe; every refusal names a real violation. The corpus stays outside the repository; an invented corpus goes into the tests.
  3. **A guard that breaks refuses.** In a real session, a guard that throws refuses the call.
  4. **The guards act only where the team-os block is**, except the credential guard, proven in a session outside an adopted repository.
  5. **They cost nothing noticeable:** each guard decides in under 10 ms per command, on average, over the replay corpus.
  6. **Each rule whose guard is now a hook** changes its `Enforced by` from "to build" to the hook, through `amend-standard`.
- **Out of scope.**
  - Codex, OpenCode and other agents: they do not run mods. pre-commit and CI cover them ([ADR 0028](../../decisions/0028-write-hooks-as-a-mod-and-the-validator-in-node-with-one-shared-reader.md)).
  - `prompt` and `agent` hooks, because a model decides.
  - Promoting any rule to `block`, which is its own amendment.
  - The skills export script, and F6 of the validator.
  - Enforcing the hooks through managed settings, which waits for an Enterprise plan.
- **Decided so far.** The frame, size 2 and an appetite of 8 hours of work (D-1).
- **Where it is.** Measuring and mapping (step 2): the diagnosis and what exists.
- **What comes next.** The research questions, answered with sources and with the mods API tried in an isolated configuration. Then the spec.
- **Rules that govern this work.** TO-TST-2 (each guard is seen to fail with a mutation), TO-TST-3 (a guard fails when its scan is empty), TO-TST-10 (the same verdict on every machine), TO-WRK-4 (figures with the command that produced them), and this repository's [`AGENTS.md`](../../../AGENTS.md).

## §4. Decisions

| Id | Decision | Approved | Where |
|---|---|---|---|
| D-1 | **The frame, size 2, and an appetite of at most 8 hours of work.** The guards that refuse or ask come first; the three warnings only if the time allows. Hours are counted in §6, because a "working session" cannot be checked: the validator had an appetite of two sessions and fit in one stretch of about 4 hours (commits `3d8b9f5` at 08:33 to `cd1f7a6` at 12:37). | «okey entienmd, proced apruebo» (the maintainer, 2026-12-21) | this file |

## §5. Log

| Date | What happened |
|---|---|
| 2026-12-21 | Opened. The frame is drafted for the maintainer. |
| 2026-12-21 | The maintainer asked what "two working sessions" meant. The unit could not be checked, so the appetite became 8 hours of work, counted in §6. |
| 2026-12-21 | Frame approved (D-1). Sitting 1 starts. |

## §6. Time spent

The appetite is 8 hours of work. A sitting is one continuous stretch of work on this initiative; its start and end are local time (UTC−5).

| Sitting | Date | Started | Ended | Hours |
|---|---|---|---|---|
| 1 | 2026-12-21 | 16:52 | open | |

**Spent:** 0 h of 8 h. A warning goes to the maintainer when 2 hours remain.
