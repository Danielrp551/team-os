# A session is stopped before an action the standard forbids

> Opened 2026-12-21 by the maintainer, because seven rules and two decisions depend on stopping an action during a session, and today only review covers them.
> Size: 2 · Appetite: at most 8 hours of work, counted in §6 from the approval of the frame; the three warnings (TO-TST-8, TO-WRK-1, TO-WRK-5) only if they fit · Working copy: the main clone, one branch per phase.
> **Closed 2026-12-24. Verdict: scale, accepted by the maintainer.** F1 to F5 run on `main`; the three warnings of F6 are a follow-up.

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
  1. **Every guard in scope exists in the mod** (the three warnings only if the appetite allows, D-1), and in a real Claude Code session it acts on both shell tools, Bash and PowerShell: each seeded command is refused, asked or warned under its rule id.
  2. **No safe command is refused.** Replaying the shell commands of this repository's own sessions through the guards refuses none that is safe for a violation; every such refusal names a real violation. A command refused only because it could not be read (D-7) counts against the unreadable limit of the spec instead. The corpus stays outside the repository; an invented corpus goes into the tests.
  3. **A guard that breaks refuses.** In a real session, a guard that throws refuses the call.
  4. **The guards act only where the team-os block is**, except the credential guard and the standard guard (D-3, D-4), proven in a session outside an adopted repository.
  5. **They cost nothing noticeable:** each guard decides in under 10 ms per command, on average, over the replay corpus.
  6. **Each rule whose guard is now a hook** changes its `Enforced by` from "to build" to the hook, through `amend-standard`.
- **Out of scope.**
  - Codex, OpenCode and other agents: they do not run mods. pre-commit and CI cover them ([ADR 0028](../../decisions/0028-write-hooks-as-a-mod-and-the-validator-in-node-with-one-shared-reader.md)).
  - `prompt` and `agent` hooks, because a model decides.
  - Promoting any rule to `block`, which is its own amendment.
  - The skills export script, and F6 of the validator.
  - Enforcing the hooks through managed settings, which waits for an Enterprise plan.
- **Decided so far.** The frame, size 2 and an appetite of 8 hours of work (D-1). A command a guard cannot read asks (D-2). Outside adopted repositories only a narrow credential guard acts, and lets a call pass when it fails (D-3). The standard guard asks wherever a file carries the standard's header (D-4). A status line shows that the guards are on (D-6). In auto mode the dialog hides the guard's reason, so an unreadable command is refused once with the reason and a readable way to write it, and asks only when the same command comes again (D-7). Every other ask of team-os works the same way: refused once with the reason and what to do, asked when the agent repeats the command (D-8). The design is approved: every open decision is settled. The engineering choices of the design (D-5).
- **Where it is.** F1 to F5 run on `main` since 2026-12-24, at 0.0.42. Each phase rolls back by reverting its commits, named in its DONE.md.
- **The verdict, against the success criterion (measured 2026-12-22 to 2026-12-24):**
  1. **Every guard in scope acts in a real session, on Bash and PowerShell:** met, in each phase's real sessions. The three warnings were left out by D-1.
  2. **No safe command is refused:** met. The replay of 1,464 real commands refuses none; one is unreadable (0.07%).
  3. **A guard that breaks refuses:** met, in a real session (F1).
  4. **Only the credential and standard guards act outside adopted repositories:** met, in a real session outside one.
  5. **Under 10 ms on average:** met. 1.5 ms on average over the replay, 9.9 ms at the 99th percentile.
  6. **Each rule names its hook:** met. Five rules and two declarations, amended in F5.

  **Scale:** the guards go to the first company's instance. What the work taught: a guard that refuses pushes the agent to another way and adds friction, so hiding values (D-10) and guiding once (D-11) protect better; and in auto mode the dialog hides the guard's reason, so the reason goes to the agent first (D-8).
- **What comes next.** Nothing in this initiative. The maintainer accepted the verdict on 2026-12-24 (human checkpoint 4): «apruebop,procede». The three warnings are a follow-up in the core's STATUS. The lesson went to `build-system`: the appetite is measured in hours of work.
- **Rules that govern this work.** TO-TST-2 (each guard is seen to fail with a mutation), TO-TST-3 (a guard fails when its scan is empty), TO-TST-10 (the same verdict on every machine), TO-WRK-4 (figures with the command that produced them), and this repository's [`AGENTS.md`](../../../AGENTS.md).

## §1. Measured diagnosis (2026-12-21)

The corpus is every shell command of this repository's sessions: the main transcript and its 23 subagent transcripts, deduplicated by tool-call id. It stays on the maintainer's laptop, because it holds paths and names that must not be public.

| Fact | Figure | How it was measured |
|---|---|---|
| Rules whose guard is a hook still to build | 7 | `grep "Enforced by:.*hook"` over `plugins/team-os/standard/*.md`: TO-GIT-2, 4, 5, TO-TST-8, TO-WRK-1, 5, 6 |
| Shell commands in the corpus | 994, all Bash | a Node script over the transcripts' `tool_use` entries |
| Edit and Write calls in the corpus | 401 | the same script |
| Commands with `git add`, `git commit`, `git push` | 57, 47, 49 | regular expressions over the corpus |
| `git add -A`, `--all` or `.` | 4, all inside throwaway repositories the session built in the scratchpad for tests | the same expressions, then each match read by hand |
| `--no-verify` | 3: one real, on a throwaway test repository; two only text (a search of git's documentation, and Go source in an experiment) | the same |
| Force pushes | 1, `--force-with-lease` to `main`, during the history rewrite the maintainer approved | the same |
| Writes to `plugins/team-os/standard/` | 31 through Edit or Write, 36 through Bash (`node -e … writeFileSync`, `sed -i`) | the script, over Edit and Write paths and Bash commands |
| Commands with a pipe | 891 of 994; 34 of them set `pipefail` | the same |
| Blocks by the credential hook of empresa-os | 2, both false positives: a `grep` filter and a counting script that held the folder's name inside a string; neither touched a credentials folder | the hook's message, searched in the transcript |
| Bash and PowerShell calls across all the maintainer's local sessions | 296,874 Bash and 17,173 PowerShell (5.5%), in 10 and 9 projects | a streaming Node script over every transcript on the laptop |

**What the figures say:**
- **No rule was broken in this repository.** Every real use of `git add -A` or `--no-verify` happened in a throwaway repository. A guard gated by the session's project folder would refuse them; a guard gated by the folder the command really acts on would not.
- **Matching the raw command text is not enough.** Two of three `--no-verify` matches were text, not a flag, and both blocks of the credential hook were text inside a string.
- **An amendment guard on Edit and Write alone misses most edits:** 36 of 67 writes to the standard went through Bash.
- **A warning on every pipe would fire on 9 commands of 10.** TO-TST-8 needs a narrower target, or it is noise.
- **PowerShell is a real path,** about one shell call in twenty across the maintainer's projects.

## §2. What already exists

**The credential hook of empresa-os** (`plugins/empresa-os/scripts/proteger-secretos.mjs`, 168 lines, read 2026-12-21), the closest prior art:
- A `PreToolUse` command hook with the matcher `Bash|PowerShell`, run as `node …`, so it needs Node on the machine.
- It acts only when the command contains `git add`, `commit`, `stash` or `push`. Then it splits the whole command on spaces and `; | &`, and refuses when any token looks like a credential path. That split is what caught text inside strings.
- It removes the `-m "…"` message before splitting, so a commit message cannot trigger it.
- It also runs `git status --porcelain` in the session's folder, to catch a credential file that `git add -A` would sweep in.
- It **fails open** on its own errors, the opposite of [ADR 0028](../../decisions/0028-write-hooks-as-a-mod-and-the-validator-in-node-with-one-shared-reader.md).

**The validator's pure reader** (`plugins/team-os/lib/`): five modules that import only one another, so a mod can import them. `repo.mjs` already finds the team-os block (`findBlock`, `BEGIN`, `END`), and `declarations.mjs` reads the declarations and the runbook path.

**The contracts the guards read**, all written and accepted:

| Contract | Where | What a guard needs from it |
|---|---|---|
| The team-os block of `AGENTS.md` | [block template](../../../plugins/team-os/templates/repo/agents-block.md) | Whether a folder is adopted |
| The shared branches | [`standard/declarations.md`](../../../plugins/team-os/standard/declarations.md), and «Shared branches» in the [instance template](../../../plugins/team-os/templates/instance/declarations.md) | Which branches TO-GIT-4 protects |
| The commands that touch production | «Commands that touch production» in the [runbook template](../../../plugins/team-os/templates/instance/incident-runbook.md) | The patterns TO-WRK-6 asks about. Today they are a free list of examples, not a format |
| The standard's files | `plugins/team-os/standard/`, the company's and the project's standard folders | What the amendment guard watches |

**The mods API, read on 2026-12-21** (code.claude.com/docs/en/plugins/mods, `events.md`):
- `tool.call` with a matcher such as `{ tool: 'Bash' }` gives `e.command`; returning `{ deny }` refuses the call with no prompt.
- `tool.check` returns `allow`, `ask` or `deny`, and `$.ui.ask` asks the person a question, which rejects in `claude -p`.
- A hook that throws or times out is skipped and the call goes on, unless a `.catch` handler refuses it.
- `turn.complete` fires when a turn ends, which is where TO-WRK-5 would look.

**Questions for research:**
1. **The mods API, tried on Claude Code 2.1.353 in an isolated configuration:** whether `.catch` refuses for real; whether one matcher covers Bash and PowerShell and what `e.command` holds for each; `tool.call` against `tool.check` for refusing and for asking; what `ask` does in auto mode and in `claude -p`; the time limit; and what a person sees when the mod does not load.
2. **How a mod reads files:** the session's project folder, the folder a command acts on, and a file of another installed plugin, such as the company's runbook and declarations.
3. **How to tell a real flag from text:** what Claude Code itself gives a hook about a compound command, and how existing guards parse shell commands, in Bash and PowerShell.
4. **Every spelling the git guards must catch, and the ones they must leave alone:** for example `git commit -n` skips hooks but `git push -n` is a dry run, a `+` refspec forces a push, and `git -c core.hooksPath=` skips hooks without the flag.
5. **Existing command guards for coding agents,** from Anthropic and from the community: what they block, how they ask, and how they keep false positives down.
6. **How to test a mod without a real session,** so each guard can be seen to fail in CI (TO-TST-2).

## §3. Phases

| Phase | What it delivers | Criteria | State |
|---|---|---|---|
| F1 | The skeleton: the reader for both shells, which repository a command acts on, the staging guard, unreadable commands, the mod with its failure handler and status line, and CI that loads it | AE1 to AE4, AE21, AE23 to AE29, and AE30 in adopted repositories, for staging | on `main` since 2026-12-22 ([DONE](phases/F1-skeleton/DONE.md)) |
| F2 | Commands carried by other commands; skipping hooks; rewriting branches; refuse once, then ask (D-7, D-8) | AE5 to AE13, AE22 | on `main` since 2026-12-23 ([PLAN](phases/F2-carried-hooks-push/PLAN.md), [VERIFICATION](phases/F2-carried-hooks-push/VERIFICATION.md), [DONE](phases/F2-carried-hooks-push/DONE.md)) |
| F3 | Production commands, with the contract changes in `adoption.json`, the runbook template, `adopt-repo` and the validator | AE14 to AE16 | on `main` since 2026-12-23 ([PLAN](phases/F3-production/PLAN.md), [VERIFICATION](phases/F3-production/VERIFICATION.md), [DONE](phases/F3-production/DONE.md)) |
| F4 | The guards that act in every folder: credentials and the standard, failing open outside adopted repositories | AE17 to AE20, AE32 to AE36, and AE30 outside adopted repositories | on `main` since 2026-12-24 ([PLAN](phases/F4-everywhere/PLAN.md), [VERIFICATION](phases/F4-everywhere/VERIFICATION.md), [DONE](phases/F4-everywhere/DONE.md)) |
| F5 | The close: the amendments that name each hook, the person's interactive check, and `adopt-repo`'s guide to the status line | AE31 | on `main` since 2026-12-24 ([PLAN](phases/F5-close/PLAN.md), [VERIFICATION](phases/F5-close/VERIFICATION.md), [DONE](phases/F5-close/DONE.md)) |
| F6 | The warnings of TO-TST-8, TO-WRK-1 and TO-WRK-5, if the appetite allows | to be specified | not started |

## §4. Decisions

| Id | Decision | Approved | Where |
|---|---|---|---|
| D-1 | **The frame, size 2, and an appetite of at most 8 hours of work.** The guards that refuse or ask come first; the three warnings only if the time allows. Hours are counted in §6, because a "working session" cannot be checked: the validator had an appetite of two sessions and fit in one stretch of about 4 hours (commits `3d8b9f5` at 08:33 to `cd1f7a6` at 12:37). | «okey entienmd, proced apruebo» (the maintainer, 2026-12-21) | this file |
| D-2 | **A command a guard cannot read asks the person** (AE24), saying why. Passing was discarded: the guard would be blind exactly where an agent writes something unusual, such as `git add $FILES`. Refusing was discarded: it stops legitimate commands and breeds the noise that gets guards turned off. The replay keeps unreadable commands under 2% | «vamos con al A» (the maintainer, 2026-12-21) | [spec.md](spec.md) AE24 |
| D-3 | **Outside adopted repositories, only a narrow credential guard acts, and a failure there lets the call pass** (AE25, AE32 to AE35). It reads arguments, not text, and lets look-alikes pass. Nothing at all was discarded: it breaks ADR 0012 and ADR 0026. Refusing on failure everywhere was discarded: one bug would stop every shell command on the machine | «okey apruebo,procede» (the maintainer, 2026-12-21) | [ADR 0030](../../decisions/0030-outside-adopted-repositories-guard-only-credentials-and-let-a-failure-pass.md) |
| D-4 | **The standard guard asks wherever a file carries the standard's header**, in any folder, and lets a call pass when it fails outside adopted repositories (AE17 to AE20, AE36). Asking only in adopted repositories was discarded: the company's and the core's standards would rest on a CI check that runs after the edit and does not stop a merge | «vamos por la opcion B» (the maintainer, 2026-12-21) | [ADR 0031](../../decisions/0031-outside-adopted-repositories-guard-credentials-and-the-standard-and-let-a-failure-pass.md), which supersedes ADR 0030 |
| D-6 | **A status line shows that the guards are on** (AE30): `team-os: guards on` in an adopted repository, `team-os: credentials and standard` elsewhere. A missing line means the guards are off. Nothing visible was discarded: nobody would notice the guards turning off. A `/team-os` command was left for later: more interface for a question few would ask | «vamos con la ocpion B» (the maintainer, 2026-12-21) | [spec.md](spec.md) AE30 |
| D-7 | **An unreadable command is refused once, then asked** (AE24, in part supersedes D-2). In auto mode Claude Code's dialog shows its own text, not the guard's reason, and the agent never receives the reason of an ask (F1's interactive check, 2026-12-22). So the first time, the guard refuses with the reason and a readable way to write the command, and the agent usually rewrites it with no one interrupted; when the same command comes again in the session, it asks. Leaving the generic dialog was discarded: people would approve without knowing why. Refusing always was discarded in D-2. **Friction is a design cost:** the person should almost never see a guard, and every guard says how to go on, not only that it stops | «vamos por lo que dices, pero recuerda no queremos generar fricción… si los usuarios sienten fricción, se quejarán y tendremos resistencia al cambio» (the maintainer, 2026-12-23) | [spec.md](spec.md) AE24 |
| D-8 | **Every ask of team-os is refused once first** (AE5, AE14, AE17 to AE19, AE24). The first time a command or an edit would be asked in the session, it is refused with the rule, the reason and what to do; when the agent repeats the same call, the person is asked. A person who asked for it sees one dialog, as before; an agent that chose it alone, such as skipping hooks after pre-commit failed, reads why and fixes the cause, and nobody is interrupted. Production keeps its dialog every time it is repeated (TO-WRK-6); the refusal only gets the agent to explain first. Asking directly was discarded: in auto mode the dialog hides the reason, and it interrupts the person even when they asked for nothing | «okey vamos con la opción A» (the maintainer, 2026-12-23) | [spec.md](spec.md) |
| D-9 | **The appetite grows from 8 to 11 hours of work,** for F4 and F5. At 6.0 hours, F1 to F3 were on `main` and the warning of D-1 went to the maintainer. F4 guards credentials and the standard in every folder, which nothing guards today, and closes the promises of ADR 0012 and ADR 0031. Cutting the initiative at F3 and moving F4 to its own initiative was discarded: it leaves those promises open for no gain. The three warnings of F6 stay out | «apruebo,pocede tenemo queavnazar! recu erda el margen grande que tenemos de otkens por gastar, usemolos para anvazar todo loq uep odamos» (the maintainer, 2026-12-23) | this file |
| D-10 | **A credential file is shown with its values hidden, not refused** (AE32, AE34). `cat .env`, `grep KEY .env`, `git diff .env`, and the Read and Grep tools on a credential file run, and the mod hides what they return before the model sees it: each `NAME=value` becomes `NAME=•••• (N characters)`, and a key file's content is withheld whole. Staging a credential (`git add .env`) is still refused. A real session on Claude Code 2.1.355 showed it: the model received `API_KEY=••••` from both `cat .env` and Read, and the value appeared nowhere in what it received. Refusing Read too was discarded: the agent could not tell a missing variable from an empty one without asking the person. Guarding the shell only, as the spec said, was discarded: Read would print what `cat` may not | «okey apruebo, procede» (the maintainer, 2026-12-23), after asking whether refusing was too much regulation for the people who use it | [spec.md](spec.md) AE32 |
| D-11 | **The standard guard asks the person nothing** (AE17 to AE19, AE36). The first time in a conversation, in each agent loop, that the agent edits a file of the standard, the edit is refused with what to do: explain each change to the person with its final text, wait for their approval in the chat, then edit through `amend-standard`. After that, its edits to the standard pass. A dialog before every edit was discarded: one amendment edits the same file several times, and the person had already approved it in the chat. A dialog once per file was discarded as just as manual. Supersedes in part ADR 0027 and ADR 0031 | «okey apruebo esta se me mejor, procede» (the maintainer, 2026-12-24), after he proposed it: «no seria mas facil en la sesion digamos tu me lo epxlciasm adetlale los cmbios tel os apruebio y haces los edits necesarios?» | [ADR 0033](../../decisions/0033-guide-the-agent-once-before-it-edits-the-standard-and-let-the-person-approve-in-the-chat.md) |
| D-5 | **Engineering choices, reported.** Our own reader for the subset of each shell the guards need, with "unreadable" instead of guessing; no vendored parser. One `tool.check` hook with its own `.catch`. Company facts (shared branches, production patterns) copied into `.team-os/adoption.json`, as the prefix and the deny rules already are. Reasons in English (ADR 0009). `git add -u` without a path is refused, because TO-GIT-2 requires an explicit path. Skipping hooks is asked, because TO-GIT-5 allows it when the person asks | resolved by engineering, reported to the maintainer | [design.md](design.md) |

## §5. Log

| Date | What happened |
|---|---|
| 2026-12-21 | Opened. The frame is drafted for the maintainer. |
| 2026-12-21 | The maintainer asked what "two working sessions" meant. The unit could not be checked, so the appetite became 8 hours of work, counted in §6. |
| 2026-12-21 | Frame approved (D-1). Sitting 1 starts. |
| 2026-12-21 | Diagnosis measured (§1) and what exists mapped (§2), with six research questions. |
| 2026-12-21 | Research written: the mods API tried on 2.1.354, the git spellings run on 2.45.1, and the two most adopted guards read. A guard fails closed only with its own `.catch`; a hook's ask always goes to a person; a mod that does not load guards nothing. |
| 2026-12-21 | Spec written, and reviewed by a fresh reader (`review-code`, mode D): 25 findings. The author settled 21 from the documents and the rules; four go to the maintainer as D-2, D-3, D-4 and D-6. Criteria 1 and 4 of §0 reworded to match D-1 and the open questions. Design drafted. |
| 2026-12-21 | F1 planned; a fresh reader found 15 gaps in the plan, and the plan was rewritten. The main one: Claude Code's usual commit, `-m "$(cat <<'EOF' … )"`, would have asked on every commit, so `$( … )` is read in F1. |
| 2026-12-21 | F1 built test first. The replay of the corpus first asked 24 times (2.41%): known variables, functions, a subshell's redirections and process substitutions were then read, and read-only git commands in an unknown folder pass. It ended at 1 ask, a command bash itself cannot parse. |
| 2026-12-21 | Judgment call: a quick reject and a per-call file cache were added in F1, not F2, because the real session measured the mod's own time at about 11 ms, over the 10 ms of the spec. After them, 9.1 ms. |
| 2026-12-22 | The diff reviewed by a fresh reader (`review-code`, mode A): nothing severe, ten findings, all fixed with tests first. CI green on Linux and Windows. F1 waits for the merge. |
| 2026-12-22 | The maintainer approved the merge and asked for the interactive check to be run for him. It ran on his laptop: `git add -A` refused, the ask reaching the person in auto mode, and the status line in an adopted repository and not in a plain one. It found the plugin's name drawn twice in the status line, fixed in 0.0.34, and the guard's reason missing from auto mode's dialog, an open question. F1 merged. |
| 2026-12-23 | The maintainer asked for the auto-mode question in plainer words, then chose D-7, with a warning that friction brings complaints and resistance to change. |
| 2026-12-23 | The maintainer chose D-8, and asked to move as fast as the weekly limit allows. |
| 2026-12-23 | F2 planned; a fresh reader found 13 gaps in the plan, all taken into the design, the main one an encoded PowerShell command that would have passed unread. F2 built, its 21 mutations each caught, the replay of 1,464 commands with no refusal, and real sessions in Bash and PowerShell. CI green on the branch. |
| 2026-12-23 | The diff reviewed by a fresh reader who fuzzed the guards: 12 findings, the main one `bash -euo pipefail -c 'git add -A'` passing every guard; all fixed test first, and 32 mutations each caught. |
| 2026-12-23 | The maintainer approved the merge. F2 on `main` as 0.0.36, CI green. |
| 2026-12-23 | F3 planned; a fresh reader, who also read Claude Code's permissions page, found 11 gaps, all taken into the design and tested first. F3 built: 23 mutations caught, the replay with eight invented production patterns without a false ask, and a real session. CI green on the branch. |
| 2026-12-23 | The diff reviewed by a fresh reader who fuzzed it: 11 findings, the worst a `cd` making every command possible production and a match that took 28 seconds; all fixed with tests, 39 mutations caught. Reading every `cd` in full costs about 3 ms more per command, within the spec. |
| 2026-12-23 | At 6.0 hours the maintainer was warned that 2 remained. He approved the merge of F3, on `main` as 0.0.38 with CI green, and an appetite of 11 hours (D-9). Sitting 6 starts. |
| 2026-12-23 | F4 planned; a fresh reader found 16 gaps, and the engineering ones were fixed test first. The maintainer asked whether refusing the Read tool too was more regulation than help. Showing credential files with their values hidden replaced refusing them (D-10), after a lab mod proved it in a real session. |
| 2026-12-24 | The maintainer asked for no dialog on the standard: he approves the changes in the chat, and the agent is told once to wait for that (D-11, ADR 0033). F4 built and shown in real sessions; CI green on the branch at 0.0.39. |
| 2026-12-24 | The diff reviewed by a fresh reader who fuzzed it: 12 findings, the worst values leaking through `git diff` and search context lines; all fixed test first. 40 mutations caught, after one more test. The run hung on the old header pattern, so each CI job now stops after 15 minutes. The replay: no false refusal, mean 1.49 ms. Sitting 11 starts. |
| 2026-12-24 | The maintainer approved the merge of F4, on `main` as 0.0.40 with CI green, and asked to stop less: that answer waited about nine hours. Sitting 12 starts, and F5 with it. |
| 2026-12-24 | F5's interactive check ran in real sessions, with a credential file the company declares, because the laptop's own secret hook keeps test `.env` files off it. Read, `cat` and `Get-Content` showed names and lengths, no value, and the transcript on disk holds none. `Select-String` hid the names too; fixed test first, three mutations caught. The amendments are drafted, waiting for the maintainer's approval in the chat. |
| 2026-12-24 | The maintainer approved the seven amendments, the verdict "scale", the lesson for `build-system` and the merge of F5 («apruebop,procede»). The initiative closes. |

## §6. Time spent

The appetite is 11 hours of work (D-9; 8 until then). A sitting is one continuous stretch of work on this initiative; its start and end are local time (UTC−5). A sitting ends when the work waits for the maintainer for more than 15 minutes, and that wait is not counted.

| Sitting | Date | Started | Ended | Hours |
|---|---|---|---|---|
| 1 | 2026-12-21 | 16:52 | 17:53 | 1.0 |
| 2 | 2026-12-21 | 18:44 | 19:31 | 0.8 |
| 3 | 2026-12-22 | 00:15 | 00:31 | 0.3 |
| 4 | 2026-12-22 | 12:07 | 12:40 | 0.6 |
| 5 | 2026-12-23 | 14:38 | 17:55 | 3.3 |
| 6 | 2026-12-23 | 20:42 | 20:55 | 0.2 |
| 7 | 2026-12-23 | 21:22 | 21:38 | 0.3 |
| 8 | 2026-12-23 | 22:46 | 22:47 | 0.0 |
| 9 | 2026-12-24 | 00:27 | 00:31 | 0.1 |
| 10 | 2026-12-24 | 00:51 | 01:29 | 0.6 |
| 11 | 2026-12-24 | 09:14 | 09:26 | 0.2 |
| 12 | 2026-12-24 | 18:48 | 19:12 | 0.4 |
| 13 | 2026-12-24 | 20:02 | 20:20 | 0.3 |

**Spent:** 8.1 h of 11 h (D-9), counted at the end of each sitting. Between sittings 2 and 3 the work waited on a review subagent that ran for hours, and between sittings 10 and 11 on a mutation run that hung; those waits are not counted. A warning goes to the maintainer when 2 hours remain.
