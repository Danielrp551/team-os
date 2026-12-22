# F1 · skeleton · Verification

Written before implementing, so the bar cannot move once results are in. The evidence column is filled afterwards.

**Level:** 1 is an automated test, 2 a measurement by a script, 3 a run of the real Claude Code, 4 the maintainer's own check in his interactive session.

## Rules for the reads

- Everything runs on the maintainer's laptop or in CI. Nothing touches a company repository.
- The real-session runs use a throwaway repository in the scratchpad, with an invented team-os block, loaded with `claude -p --plugin-dir plugins/team-os --model haiku --output-format stream-json`. The answer is read from the tool results in the stream, and a run may be repeated once if the model did not call the tool asked for.
- The replay reads the corpus on the laptop. The repository gets only counts and invented examples.
- Nothing is written under the session's watched mods folder.

## Preconditions

- Claude Code 2.1.354 on the laptop, and the same version pinned in CI.
- `main` green before the phase branch starts.
- The corpus extracted with the counting script of §1 of `STATUS.md`, rewritten as JSONL of `{ tool, command }` lines in session order, in the maintainer's scratchpad.

## By acceptance criterion

| Criterion | How it is checked | Environment | Expected | Evidence | Level |
|---|---|---|---|---|---|
| AE1, AE2 | `node --test "tests/hooks/*.test.mjs"`, the refused staging rows of the plan | local; CI on Linux and Windows | Each answer is refuse, with rule TO-GIT-2 | | 1 |
| AE3 | The same, the `git commit -a` rows | local, CI | Each answer is refuse, with rule TO-GIT-2 | | 1 |
| AE4 | The same, the passing staging rows | local, CI | Each answer is pass | | 1 |
| AE21 | The same, the data rows, Claude Code's usual commit included | local, CI | Each answer is pass | | 1 |
| AE22, in part | The same, `$( … )` and an unquoted heredoc that run `git add` | local, CI | Each answer is refuse, with rule TO-GIT-2 | | 1 |
| AE23 | The same, the PowerShell rows | local, CI | Each answer equals the Bash row it mirrors: refuse with TO-GIT-2, or pass | | 1 |
| AE24 | The same, the unreadable rows | local, CI | Each answer is ask, with a reason that names what could not be read. The look-alikes of `git` pass | | 1 |
| AE25 | The same, `where.test.mjs`: no block, a fenced marker only, no end marker | local, CI | Each answer is pass, and `startAdopted` is false | | 1 |
| AE26 | The same: from a folder that is not adopted, `cd r && git add -A`, `git -C r add -A` into an adopted `r` | local, CI | Each answer is refuse, with TO-GIT-2 | | 1 |
| AE27 | The same: from an adopted folder, `cd t && git add -A` into a nested repository, and `mkdir t && cd t && git init && git add -A` | local, CI | Each answer is pass | | 1 |
| AE28 | `claude plugin test plugins/team-os`, the throwing rows | local, CI | In an adopted folder: deny, with the guard's name and `enabledPlugins`. Outside one: the engine's verdict. `AGENTS.md` unreadable: deny | | 1 |
| AE29 | `node --test tests/hooks/check-mod.test.mjs` in the mod job | CI | The script fails on the three seeded copies and passes on the real mod | | 1 |
| AE30, in adopted repositories | `claude plugin test`, the status rows | local, CI | `team-os: guards on` in an adopted folder; cleared outside | | 1 |
| AE30, seen | The maintainer opens `claude --plugin-dir <core>/plugins/team-os` in the throwaway adopted repository | his laptop | The line `team-os: guards on` under the prompt; gone in a folder that is not adopted | | 4 |
| AE1 and AE23 in a session | The real-session run: the model runs `git add -A` with Bash, then with PowerShell, then `git add src/a.ts`, then a commit in Claude Code's usual form | local | The first two denied with a reason that starts with `TO-GIT-2`; the last two run | | 3 |
| `$.fs` | The same run, with `.git` as a folder, then as a file, and `AGENTS.md` turned into a folder | local | Adopted, adopted, and denied by the failure handler | | 3 |
| Each guard is seen to fail | Remove each check listed in the plan's Tests, one at a time | local | The named tests fail each time; restored, all pass | | 1 |
| Speed | `node tests/hooks/replay.mjs <corpus> --adopted <this repository>` | local | Mean under 10 ms and 99th percentile under 50 ms per call; the real-session debug log's `tool.check` times also under 10 ms on average | | 2 |
| No false refusals | The same replay, every refusal and ask read by hand | local | 0 refusals or asks of calls the spec says pass. A refusal or ask of a real violation counts as correct | | 2 |
| Unreadable | The same replay | local | Under 2% of the shell commands | | 2 |

## Real state after deploying

- What is serving: the plugin version on `main` after the merge, read from `plugin.json` in the commit.
- Data: none.
- Measurement against the success criterion: the replay's figures, and the real-session runs.

## Result

To be filled.
