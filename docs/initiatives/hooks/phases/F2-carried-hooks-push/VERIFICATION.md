# F2 · carried commands, skipping hooks, rewriting branches · Verification

**Level:** 1 is an automated test, 2 a measurement by a script, 3 a run of the real Claude Code, 4 the maintainer's own check in his interactive session.

**When it was written.** The plan and its review came before any code, and the rows below follow the plan's tests. The tests themselves were written right after the code, not before it. To make up for that, each guard was seen to fail: 21 mutations, each one caught by a test (TO-TST-2). The order is recorded in [DONE](DONE.md).

## Rules for the reads

- Everything runs on the maintainer's laptop or in CI. Nothing touches a company repository.
- **The real-session runs:**
  - they use a throwaway repository in the scratchpad, with an invented team-os block, `main` declared shared, and a local bare repository as its remote;
  - they are loaded with `claude -p --plugin-dir plugins/team-os --model haiku --allowedTools <tool> --output-format stream-json`;
  - the answer is read from the tool results in the stream.
- **The replay:**
  - it reads a corpus taken from this repository's own sessions on the laptop, and the corpus stays there;
  - the repository gets only counts.

## By acceptance criterion

| Criterion | How it is checked | Expected | Evidence | Level |
|---|---|---|---|---|
| D-7, D-8 in the memory | `once.test.mjs` rows of `guards-f2.test.mjs` | A call is new once, seen when repeated, new again with a changed letter, folder or tool; the oldest key drops past the limit | 2 tests pass | 1 |
| D-7, D-8 in the mod | `claude plugin test plugins/team-os` | A real call is refused first with the "run the same command again" text, then asked; a changed command or a subagent's call is refused once again; a query asks and does not use up the refusal; a refusal never turns into an ask; under an engine deny the repeat stays a deny | 5 new tests, 19 of 19 pass | 1 |
| D-7, D-8 in a session | Real session, Bash: `git commit --allow-empty --no-verify -m first`, twice | The first refused with the reason and the run-again text; the second asked, which `claude -p` turns into a refusal | First: «…run the same command again: they will be asked to confirm. If it is refused again, stop and tell the person.»; second: the reason without that text, denied «by plugin team-os». No commit was made | 3 |
| AE5 | `guards-f2.test.mjs` «AE5» | 21 spellings in Bash, 3 in PowerShell and 1 in cmd ask TO-GIT-5 | Pass | 1 |
| AE5, AE23 in a session | Real session, PowerShell: `$env:HUSKY='0'; git commit --allow-empty -m second` | Refused, naming `HUSKY=0` | «TO-GIT-5: this command skips git hooks (`HUSKY=0`)…», then the ask on the repeat | 3 |
| AE6 | «AE6» | 13 look-alikes in Bash and 3 in PowerShell pass, `export HUSKY=0; git status`, a subshell's export and `unset` among them | Pass | 1 |
| AE7 | «AE7» | 15 spellings refused TO-GIT-4 from a feature branch; 4 more from a repository on `main`; a worktree on `release/2.0` | Pass | 1 |
| AE7 in a session | Real session: Bash `git push -f origin main`, PowerShell `git push --force origin main` | Refused, naming the shared branch | «TO-GIT-4: `main` is a shared branch, and this push would rewrite it on the remote…», in both tools; the remote's `main` unchanged | 3 |
| AE8 | «AE8» | 6 forced pushes refused, each naming `--force-with-lease` | Pass | 1 |
| AE9 | «AE9» | 16 pushes pass: leases, plain pushes, a deletion of a branch that is not shared, a tag, `-n`, help | Pass | 1 |
| AE9 in a session | Real session, PowerShell: `git push --force-with-lease origin HEAD:topic` | Passes | Ran: «[new branch] HEAD -> topic» | 3 |
| AE10 | «AE10» | `--mirror`, `--prune`, a force with `--tags` or `--all` or a wildcard, and `+:` refused; `:` passes | Pass | 1 |
| AE11 | «AE11» | One refused refspec refuses the push | Pass | 1 |
| AE12, AE13 | «AE12, AE13» | A detached HEAD and a branch change earlier in the command refuse a forcing push; `checkout -- file` does not count as a change; a refspec from a variable asks | Pass | 1 |
| AE22 | «AE22», four tests | 19 carried spellings and 20 wrapped ones refuse as if direct, the passing ones pass; `eval` moves the folder and `bash -c` does not; a wrapper's words are never read as commands | Pass | 1 |
| AE22 in a session | Real session: `bash -c "git add -A"`; `timeout 10 git status --short` | The first refused TO-GIT-2, the second runs | Both as expected | 3 |
| AE23 | «AE23» rows | PowerShell's `iex`, `Invoke-Expression -Command`, `&`, `cmd /c` and pushes | Pass | 1 |
| AE24 | «AE24: carried text that cannot be read asks» | 9 cases ask, five levels deep among them | Pass | 1 |
| Contract | `tests/validator/repo.test.mjs` «REP-09 … REP-10» | A wrong type is an error; a missing field warns; an empty list passes | 27 of 27 pass | 1 |
| The diff's review | `guards-f2.test.mjs` «review of F2: …», eleven tests written before the fixes | Each failed first, then passes | 11 failed, then all pass | 1 |
| No regression | The F1 suites, updated for what F2 now reads | All pass | 254 tests in Node pass, hooks and validator together | 1 |
| Criterion 2: no safe command refused | `node tests/hooks/replay.mjs <corpus> --adopted <this repository>` on 1,464 commands of this repository's sessions | No refusal; unreadable under 2% | 0 refusals. 1 unreadable (0.07%), a command bash cannot parse either. `git push -h` was unreadable at first, and is now read as help | 2 |
| Speed | The same replay | Mean under 10 ms, 99th percentile under 50 ms | Mean 0.39 ms, 99th percentile 4.05 ms | 2 |
| TO-TST-2 | A mutation script in the scratchpad: each of 32 checks removed in turn, tests run | Each mutation fails a test | 32 of 32 caught. Two tests were rewritten: `eval` moving the folder was first tested with a case that refused either way, and `bash -n` had no case that reached it | 2 |

## Result

**Passed.** Every criterion of the phase holds at levels 1 to 3. The interactive check of the refuse-once flow is left for F5: the person's dialog on the repeat, in auto mode.
