# F1 · skeleton · Done

## Where it runs

- **Branch `hooks-f1`, since 2026-12-22:** version 0.0.33, at `56d751b`. CI green on all eight jobs, [run 50980427269](https://github.com/Danielrp551/team-os/actions/runs/50980427269):
  - the reader's and the guards' tests on Linux (Node 22 and 24) and Windows (Node 22);
  - the mod job on Linux and Windows, with Claude Code 2.1.354 in an empty configuration.
- **On `main`:** after the maintainer approves the merge.
- **Roll back:** revert the merge. The plugin goes back to 0.0.29, with no mod and no hooks; CI loses the mod job.

## What changed in behavior

- **In a session with team-os 0.0.33 and Claude Code 2.1.287 or later,** the mod runs before every Bash and PowerShell call:
  - in an adopted repository, staging everything is refused (TO-GIT-2): `git add -A` and `git add .` in their spellings, `git stage`, `git add *`, `git add -u` with no path, and `git commit -a`;
  - a command that cannot be read and holds `git` asks, saying why. That includes git run through a wrapper or a shell reading a pipe, which F2 reads;
  - outside an adopted repository, nothing acts yet;
  - a guard that fails refuses in an adopted repository, with how to turn team-os off for one folder, and lets the call pass elsewhere;
  - the status line `team-os: guards on` shows in an adopted repository.
- **CI** fails unless the mod loads, its guard has its failure handler, it calls nothing outside the session, and its tests ran and passed.
- **The spec's "Changes" table** records it.

## The reviews

- **The plan** was reviewed by a fresh reader before any code: 15 findings, recorded with what changed in `PLAN.md`.
- **The diff** was reviewed against the spec by a fresh reader (`review-code`, mode A), who also fuzzed the reader with 60,000 strings.
  - It found nothing severe: no hang, and no staging-everything command of the spec that passes.
  - Its ten findings were fixed in `e3e4d92`, each with a test that failed first. The main ones: the status line could refuse a command no guard concerns, there were false positives on Bash arrays, arithmetic and `[[ ]]`, and `git stage` and wrappers passed.

## What remains

- **AE30, seen:** the maintainer's check of the status line in his interactive session.
- **For F2:**
  - read the commands carried by wrappers, `bash -c`, `powershell -Command`, `cmd /c` and a shell reading a pipe, which ask today;
  - read every global option of git;
  - a cache across calls, if the git commands' own time of 9 to 16 ms turns out to matter.
- **Accepted, as the spec says:** git aliases, scripts, and commands for another machine.
- **Not verified:**
  - the interactive ask dialog, in the default and auto modes, which F5's check covers;
  - the folder a subagent's calls see.
