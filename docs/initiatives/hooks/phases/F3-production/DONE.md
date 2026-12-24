# F3 · production commands · Done

## Where it runs

- **On `main` since 2026-12-23:** version 0.0.38, at `02da6f3`, a fast-forward from `d901c89` approved by the maintainer («apruebo,pocede tenemo queavnazar!»). CI green on all eight jobs, [run 51484297014](https://github.com/Danielrp551/team-os/actions/runs/51484297014).
- **Before the merge,** the branch was green ([run 51448679056](https://github.com/Danielrp551/team-os/actions/runs/51448679056) at 0.0.37, [run 51457041674](https://github.com/Danielrp551/team-os/actions/runs/51457041674) at 0.0.38), and is deleted.
- **Roll back:** revert the four commits `d901c89..02da6f3`. The plugin goes back to 0.0.36, F2's guards.

## What changed in behavior

In a session with team-os 0.0.38, in an adopted repository:

- **Production asks first** (TO-WRK-6). A command that matches one of the company's patterns is refused the first time, naming the rule and every pattern that matched, so the agent explains what it changes and how to roll it back. When the agent repeats it, the person decides (D-8).
- **It is read through** `cd`, wrappers, carried shells, package runners (`npx`, `pnpm dlx` and `exec`, `bunx`, `yarn dlx`), a shell or `source` running a script, and `pwsh -File`.
- **A word or an assignment built at run time** that could make a command match is unreadable under TO-WRK-6, with production's own text. One that cannot match passes.
- **The patterns** are Claude Code's `Bash(…)` shape:
  - `*` matches any text;
  - `:*` at the end, or a trailing ` *` when it is the only wildcard, also matches the command alone;
  - assignments before the program match the command's environment;
  - only the program's name ignores case, except in PowerShell, which ignores it everywhere.
- **The mod** keeps the session repository's production programs for the quick reject, read again when `adoption.json` changes. A command that changes folder is read in full.
- **The contract:**
  - the runbook template shows the format;
  - `adopt-repo` copies the patterns into `company.production`;
  - the validator checks the runbook (INS-06) and each repository (REP-09, REP-10).

## The reviews

- **The plan** was reviewed by a fresh reader who also read Claude Code's permissions page: 11 findings, all taken into the design and tested first. They are recorded in `PLAN.md`.
- **The diff** was reviewed by a fresh reader who fuzzed the guards 60,000 times with no throw. 11 findings, all fixed in this phase with tests:
  - **the worst:** a command that changed folder made every program count as possible production. In a repository with no patterns at all, `cd app && curl … | bash` was refused;
  - **matching backtracked:** a pattern with four `*` against a 4,000-character command took 28 seconds. It is now one pass with `indexOf`;
  - `AWS_PROFILE=$P aws …` and an `export` after the assignment slipped through;
  - `npx vercel@latest`, runner options before `exec`, `bash -x ./deploy.sh`, `source`, and `pwsh -File` slipped through;
  - many run-time words, a run-time program name, and `xargs` asked even when the written words ruled the pattern out;
  - the whole pattern ignored case, where Claude Code ignores it only for the program, and a trailing ` *` matched the command alone even beside other wildcards;
  - INS-06 misread numbered items, items over two lines, and fences.
- **Found while fixing it:** `ls | xargs acmectl deploy` passed, because the check of the leading words did not leave room for the words `xargs` adds. A test fixture with a wildcard pattern had hidden it; a list without one now tests it.

## What the measures say

- **Friction:** the replay of 1,464 commands asked nothing about production, with and without eight invented patterns.
- **Speed: the cost went up.** Reading every command that changes folder in full raised the mean from 0.35 ms to 3.51 ms per command, with a 99th percentile of 17.46 ms. With eight patterns, the mean is 4.43 ms and the 99th percentile 23.12 ms. Both are within the spec's 10 ms mean and 50 ms 99th percentile. A cache across calls, if the real session shows it matters, is the way back.

## What remains

- **For F5:**
  - the person's dialog for a production command, in an interactive session;
  - `adopt-repo`'s guide to the patterns.
- **Accepted risk:**
  - PowerShell's aliases: `rm` is not matched against `Remove-Item`;
  - `xargs -I{}`, judged as if words were added at the end;
  - aliases, configuration files and the contents of scripts.
- **Not verified:** the folder a subagent's calls see.
