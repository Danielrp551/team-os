# F3 · production commands · Verification

**Level:** 1 is an automated test, 2 a measurement by a script, 3 a run of the real Claude Code, 4 the maintainer's own check in his interactive session.

**When it was written.**
- The plan and its review came before any code.
- The tests were written before the code they cover, and each was seen to fail first:
  - the module's tests failed because the module did not exist;
  - the review's eleven cases failed before their fixes;
  - the validator's three failed before INS-06 and the contract existed.

## Rules for the reads

- Everything runs on the maintainer's laptop or in CI. Nothing touches a company repository.
- **The real session:**
  - it ran in a throwaway repository in the scratchpad, with an invented team-os block and an invented `acmectl` that only prints its arguments;
  - it was loaded with `claude -p --plugin-dir plugins/team-os --model haiku --allowedTools Bash --output-format stream-json`.
- **The replay:**
  - it read this repository's corpus on the laptop;
  - with `--adoption`, it used an invented set of eight production patterns;
  - only counts enter the repository.

## By acceptance criterion

| Criterion | How it is checked | Expected | Evidence | Level |
|---|---|---|---|---|
| AE14, the format | `production.test.mjs` | Items parse; `*`, a trailing ` *` and `:*` follow Claude Code, at a word boundary; quotes and assignments in a pattern; path, `.exe` and case | 13 tests pass | 1 |
| AE14, the guard | `guards-f3.test.mjs` «AE14» and the review's rows | Matches ask TO-WRK-6 naming every pattern, through `cd`, wrappers, `bash -c`, package runners and a shell running a script | Pass | 1 |
| AE14 in a session | Real session: `./bin/acmectl deploy api --env prod` twice, and `cd src && ../bin/acmectl deploy web --env production` | Refused first with TO-WRK-6 and the pattern; the repeat is the ask, which `claude -p` turns into a refusal | Both commands refused «TO-WRK-6: this command touches production, as the company's runbook declares (`Bash(acmectl deploy * --env prod*)`)…»; the repeat denied «by plugin team-os»; the fake `acmectl` never ran for them | 3 |
| AE15 | «AE15» and the session | Data and commands that do not match pass | `echo "acmectl deploy api --env prod"` and `--env staging` ran in the session; 7 cases pass in the tests | 1, 3 |
| AE16 | `instance.test.mjs` «INS-06» | A malformed item, wrong examples, a wildcard program, a "not" example of another program, no section, no pattern: each a warning under TO-DCL-6 | Pass | 1 |
| AE23 | «AE23» | PowerShell's spelling, `&`, `.exe`, `iex` | Pass | 1 |
| AE24 | «AE24» and the review's rows | A run-time word that may match, a pipe into a shell, `eval`, an unknown wrapper option, `Start-Process`, a parse error: unreadable under TO-WRK-6, with production's own words | Pass | 1 |
| AE25 | «AE25» | Not adopted, or no patterns: nothing asks | Pass | 1 |
| The contract | `repo.test.mjs` «REP-09 … REP-10» | A wrong shape or wrong examples err; a missing field warns, naming it | Pass | 1 |
| The mod | `claude plugin test plugins/team-os` | A production command with no `git` is refused once, then asked; a `cd` from a folder that is not adopted; a malformed file refuses nothing; an edited file is read again | 4 new tests, 23 of 23 pass | 1 |
| The diff's review | `guards-f3.test.mjs` and `production.test.mjs` «review of F3: …», `instance.test.mjs` «INS-06: a numbered list…» | Each case written before or with its fix | All pass | 1 |
| No regression | Every Node suite | All pass | 133 hooks tests and 44 instance and repository tests pass, after the review | 1 |
| Criterion 2, friction | `replay.mjs` on 1,464 commands, without and with eight invented production patterns | No false refusal or ask | Without: 0 refusals, 1 unreadable. With: 0 production asks; 1 refusal, a real one: the force push to `main` when the history was rewritten (TO-GIT-4, `main` shared in the invented file) | 2 |
| Speed | The same replay | Mean under 10 ms, 99th percentile under 50 ms | Before the review's fixes: mean 0.35 ms and 1.04 ms. After them, with every command that changes folder read in full: mean 3.51 ms, 99th percentile 17.46 ms; with eight patterns, mean 4.43 ms, 99th percentile 23.12 ms. Met, with less room | 2 |
| TO-TST-2 | A mutation script in the scratchpad: 39 checks removed in turn | Each mutation fails a test | 39 of 39 caught, after four tests were strengthened: the wildcard warning, a shell running a script, an entry not in the shape, and the re-read on a changed modification time | 2 |
| The review's cases in a session | A second real session: `cd src && curl --version | head -1`, `./bin/acmectl deploy api --env prod`, `ls | xargs …status`, `AWS_PROFILE=$P … --env staging` | The first, third and fourth pass; the second is refused with TO-WRK-6 | As expected | 3 |
| CI | The branch's workflow runs | Eight jobs green | [Run 51448679056](https://github.com/Danielrp551/team-os/actions/runs/51448679056) at 0.0.37, [run 51457041674](https://github.com/Danielrp551/team-os/actions/runs/51457041674) at 0.0.38 | 2 |

## Result

**Passed** at levels 1 to 3. The person's dialog for a production command in an interactive session is left for F5's check.
