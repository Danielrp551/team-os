# F5 · the close · Verification

**Level:** 1 is an automated test, 2 a measurement by a script, 3 a run of the real Claude Code, 4 the maintainer's own check in his interactive session.

**When it was written.** The plan came first. The finding of the real session got its test before its fix, and the test failed first.

## Rules for the reads

- Everything ran on the maintainer's laptop or in CI. Nothing touched a company repository.
- **The real sessions:**
  - Claude Code 2.1.355 ran with `claude -p --plugin-dir <core>/plugins/team-os --model haiku`, with the variables that tie it to the calling session removed, in the throwaway adopted repository `app`.
  - The maintainer asked for these checks to run on his laptop instead of by his hand on 2026-12-22 («haz esa comprobacion tuporfavor, procede, apruebo»).
  - The laptop's own secret hook, from another plugin, refuses to create a test `.env` or key file, and that is respected. The credential file is one the company declares instead: `config/app-keys.yml`, named in the deny rules of `app`'s `adoption.json`, with invented values. It runs through the same code as a `.env`. The names of the built-in credential files are covered at level 1, and by the mod's own tests.

## By acceptance criterion

| Criterion | How it is checked | Expected | Evidence | Level |
|---|---|---|---|---|
| AE32, D-10, the Read tool | Real session: Read on `config/app-keys.yml` | Names and lengths, no value, and the note on how to go on | `signing_key: •••• (26 characters)`, `webhook_token: •••• (18 characters)`, `empty_one:` and the note. The stream holds neither value | 3 |
| AE32, D-10, Bash | Real session: `cat config/app-keys.yml` | The same | The same | 3 |
| AE32, D-10, PowerShell | Real session: `Get-Content` and `Select-String` on the same file | The same | `Get-Content` the same. `Select-String` first showed `config\app-keys.yml:•••• (35 characters)`: no value, but no name either. Fixed, then `config\app-keys.yml:3:webhook_token: •••• (18 characters)` | 3 |
| What stays on disk | The child session's transcripts, searched for both values | Neither value | The key name is there, from the hidden result; neither value is (TO-SEC-1: Claude Code keeps transcripts 30 days) | 2 |
| The search-line fix | `hide-values.test.mjs` «D-10, seen in a real session…» | A search keeps its path, line number and name; a line that only looks like a search, or a host with no dot, is hidden as before | Failed before the fix, passes after | 1 |
| Each check is seen to fail (TO-TST-2) | 3 mutations of the fix: no search prefix, no fallback, any word as a path | Each caught | 3 of 3. The third survived first, and got the `localhost` case | 1 |
| AE31 | The amendments, after the maintainer's approval in the chat (D-11) | Five rules name their hook, two declarations say what reads them, each with its History line; the validator passes, AMD-01 included | Approved by the maintainer in the chat on 2026-12-24 («apruebop,procede»). Applied with one script; the validator against `main` passes with 0 errors, AMD-01 to AMD-06 included, and the queue of MUST rules still to build drops from 27 to 23 | 1 |
| Suites | `node --test` on the hooks and the validator; `claude plugin test plugins/team-os` | All pass | 335 tests of the hooks and the validator, and 33 of the mod, all pass | 1 |
| CI | The branch's workflow | Eight jobs green | [Run 51691504182](https://github.com/Danielrp551/team-os/actions/runs/51691504182) at 0.0.41; [run 51699620631](https://github.com/Danielrp551/team-os/actions/runs/51699620631) at 0.0.42, with the amendments | 1 |

## Result

**Passed** at levels 1 to 3. The plugin's own run on credential files, left from F4, ran in real sessions at the maintainer's request.
