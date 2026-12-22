# F1 · skeleton · Verification

Written before implementing, so the bar cannot move once results are in. The evidence column is filled afterwards.

**Level:** 1 is an automated test, 2 a measurement by a script, 3 a run of the real Claude Code, 4 the maintainer's own check in his interactive session.

## Rules for the reads

- Everything runs on the maintainer's laptop or in CI. Nothing touches a company repository.
- The real-session runs use a throwaway repository in the scratchpad, with an invented team-os block, loaded with `claude -p --plugin-dir plugins/team-os --model haiku --output-format stream-json`. The answer is read from the tool results in the stream, and a run may be repeated once if the model did not call the tool asked for.
- The replay reads the corpus on the laptop. The repository gets only counts and invented examples.
- Nothing is written under the session's watched mods folder.
- **Added on 2026-12-22, at the maintainer's request** («haz esa comprobacion tuporfavor, procede, apruebo»): the interactive checks ran on his laptop instead of by his hand.
  - `claude` 2.1.355 (updated from 2.1.354 on its own) ran in a pseudo-terminal (pywinpty), with the variables that tie it to the calling session removed, and its screen was read back with a terminal emulator (pyte).
  - Only the throwaway repositories `app` (adopted) and `plain` (no block) were trusted for it.
  - The screens stay in his scratchpad, because they show his paths and his other tools.

## Preconditions

- Claude Code 2.1.354 on the laptop, and the same version pinned in CI.
- `main` green before the phase branch starts.
- The corpus extracted with the counting script of §1 of `STATUS.md`, rewritten as JSONL of `{ tool, command }` lines in session order, in the maintainer's scratchpad.

## By acceptance criterion

| Criterion | How it is checked | Environment | Expected | Evidence | Level |
|---|---|---|---|---|---|
| AE1, AE2 | `node --test "tests/hooks/*.test.mjs"`, the refused staging rows of the plan | local; CI on Linux and Windows | `guards.test.mjs` «AE1, AE2»: 18 spellings, each refuse TO-GIT-2; and «review of F1»: `git stage -A`, `git stage .`, `git add *`, `git add ./.` from a subfolder. Windows, Node 24; CI on Linux (Node 22, 24) and Windows (Node 22), [run 50980427269](https://github.com/Danielrp551/team-os/actions/runs/50980427269) | | 1 |
| AE3 | The same, the `git commit -a` rows | local, CI | «AE3»: 6 spellings, each refuse TO-GIT-2; `git commit -a --dry-run` passes. Same runs | | 1 |
| AE4 | The same, the passing staging rows | local, CI | «AE4»: 14 commands, each pass. Same runs | | 1 |
| AE21 | The same, the data rows, Claude Code's usual commit included | local, CI | «AE21»: 8 commands, Claude Code's usual commit included, each pass. Same runs | | 1 |
| AE22, in part | The same, `$( … )` and an unquoted heredoc that run `git add` | local, CI | «AE22 in part»: 3 commands, each refuse TO-GIT-2. Same runs | | 1 |
| AE23 | The same, the PowerShell rows | local, CI | «AE23»: 8 refused and 5 passing PowerShell commands, the same answers as Bash. Same runs | | 1 |
| AE24 | The same, the unreadable rows | local, CI | «AE24»: 6 unreadable commands ask, each naming why; 128 KiB passes and one byte over asks; 4 look-alikes of `git` pass; «review of F1»: 10 commands ask, wrappers, a pipe into `sh` and a 5,000-level nesting among them. Same runs | | 1 |
| AE25 | The same, `where.test.mjs`: no block, a fenced marker only, no end marker | local, CI | «AE25» and `where.test.mjs` «adoption»: no block, a fenced marker and no end marker are `not`; nothing acts. Same runs | | 1 |
| AE26 | The same: from a folder that is not adopted, `cd r && git add -A`, `git -C r add -A` into an adopted `r` | local, CI | `where.test.mjs` «AE26»: 4 cases, each placed in `C:/work/repo`, adopted; `guards.test.mjs`: refuse TO-GIT-2. Same runs | | 1 |
| AE27 | The same: from an adopted folder, `cd t && git add -A` into a nested repository, and `mkdir t && cd t && git init && git add -A` | local, CI | `where.test.mjs` «AE27»: a nested repository, `mkdir && cd && git init && git add -A`, and `git clone && cd`, each `not`. Same runs | | 1 |
| AE28 | `claude plugin test plugins/team-os`, the throwing rows | local, CI | `guards.test.ts` under `claude plugin test`, 14 pass on 2.1.354: in an adopted folder a throwing guard gives deny with `enabledPlugins`; outside one, the engine's verdict; `AGENTS.md` unreadable, deny; a file error on `ls` keeps the verdict, on `git status` denies. With the `.catch` removed, 2 of those tests fail. CI on Linux and Windows, [run 50980427269](https://github.com/Danielrp551/team-os/actions/runs/50980427269) | | 1 |
| AE29 | `node --test tests/hooks/check-mod.test.mjs` in the mod job | CI | `tests/hooks/mod/check-mod.test.mjs`, 5 pass: the real mod passes; a missing `.catch`, a module that does not parse, a mod with no tests, and a `$.process` call each fail the check. On the Windows runner the check first failed because `claude` could not be started, which is the failure it exists for; fixed in `56d751b`. [run 50980427269](https://github.com/Danielrp551/team-os/actions/runs/50980427269) | | 1 |
| AE30, in adopted repositories | `claude plugin test`, the status rows | local, CI | `guards.test.ts`: `guards on` set in `/acme/app`, cleared in `/acme/plain`. The engine adds the plugin's name (next row). Same runs, and again after that fix on 2026-12-22 | | 1 |
| AE30, seen | At his request, an interactive session opened as he would: `claude --plugin-dir <core>/plugins/team-os` in the throwaway adopted repository `app`, then in `plain` | his laptop, 2.1.355, auto mode | First run: the line read `⚠ team-os: team-os: guards on`. The engine draws a plugin's line as `⚠ <plugin>: <text>`, so the name came twice. Fixed to pass `guards on`, test first: the adapter test failed, then passed. Second run: `⚠ team-os: guards on` under the prompt in `app`. In `plain`, no line, and the text nowhere in the session's output | | 3 |
| AE1 in an interactive session | The model asked for `git add -A` in auto mode, in `app` | his laptop, 2.1.355 | Denied. Under the call: «TO-GIT-2: stage files by explicit path. `git add -A` stages every change in the repository, including files nobody reviewed…». The model gave the reason and tried nothing else | | 3 |
| AE24 in an interactive session | The model asked for `timeout 10 git status` (git behind a wrapper, which F1 does not read) in auto mode, in `app`. Then the same with no team-os loaded, as a control. Then in manual mode, with an allow rule for that exact command | his laptop, 2.1.355 | With team-os in auto mode, a permission dialog; declined with Esc, the call did not run. The control ran the command with no dialog, so the dialog was the guard's ask, and auto mode did not answer it for the person. **Not met as written:** in auto mode the dialog shows Claude Code's text, «Auto mode held this command for the server-side classifier to review», not the guard's reason. In manual mode it shows «Hook tool.check requires confirmation for this command: TO-GIT-2: this command could not be read (…) [plugin:team-os]». Where Claude Code also asks for a reason of its own, its text is the one shown: «A variable in this command can't be checked before it runs» for `git add $FILES`, and «A case statement in this command can't be checked before it runs» for a `case` | | 3 |
| AE1 and AE23 in a session | The real-session run: the model runs `git add -A` with Bash, then with PowerShell, then `git add src/a.ts`, then a commit in Claude Code's usual form | local | `claude -p --plugin-dir plugins/team-os --model haiku` on 2.1.354, in a throwaway adopted repository: Bash `git add -A` denied with «TO-GIT-2: stage files by explicit path…»; PowerShell `git add -A` denied the same; `git add src/a.ts` ran; the usual commit ran and made `2e0129c` | | 3 |
| `$.fs` | The same run, with `.git` as a folder, then as a file, and `AGENTS.md` turned into a folder | local | `.git` as a folder: adopted (the run above). `.git` as a file, in a worktree: `git add -A` denied. `AGENTS.md` as a folder: `git add -A` denied by the guard itself, ending «AGENTS.md exists here but could not be read», and `git status` ran. **Differs from the expected:** the refusal comes from the guard, which counts an unreadable `AGENTS.md` as acting, not from the failure handler. The failure handler's refusal is shown in AE28 | | 3 |
| Each guard is seen to fail | Remove each check listed in the plan's Tests, one at a time | local | 23 mutations of the reader and the guards, each removed one at a time: every one fails at least one test, and the files come back byte for byte (a script in the maintainer's scratchpad). The `.catch` removed: 2 adapter tests fail. The check of AE29 fails on its 4 seeds | | 1 |
| Speed | `node tests/hooks/replay.mjs <corpus> --adopted <this repository>` | local | Replay: mean 0.31 ms, 99th percentile 3.57 ms per call. **Real session, not met as written:** the debug log's `tool.check` time averaged about 17 ms, but it includes the engine's verdict beneath the mod and another plugin of the laptop that takes about 6 ms by itself. The mod's own time, measured with a temporary debug line that was then removed: 9.1 ms on average over 8 calls, 6 of them git commands (9 to 16 ms each), and 1 ms for a command without git | | 2 |
| No false refusals | The same replay, every refusal and ask read by hand | local | Replay of 994 commands: 0 refused, 1 asked. The one asked is a command bash itself cannot parse (`bash -n`), so the ask is correct | | 2 |
| Unreadable | The same replay | local | Replay: 0.10% (1 of 994) | | 2 |

## Real state after deploying

- What is serving: version 0.0.34 on `main`, after the merge of 2026-12-22 ([DONE](DONE.md)).
- Data: none.
- Measurement against the success criterion: the replay's figures, and the real-session runs.

## Result

**Passed, with three exceptions recorded above:**
- the real-session speed row, as written, is not met. The mod's own time meets it; the debug log's time includes the engine and another plugin;
- the `$.fs` row refused through the guard instead of the failure handler. The outcome, a refusal, is the one expected;
- AE24 in an interactive session: in auto mode, the dialog that asks shows Claude Code's text instead of the guard's reason. The ask itself works: it reaches the person, and auto mode does not answer it. What to do about the missing reason is an open question for the maintainer ([STATUS](../../STATUS.md) §0).

AE30, seen, was checked on 2026-12-22 at the maintainer's request, in an interactive session on his laptop.
