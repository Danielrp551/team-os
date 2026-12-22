# F1 · skeleton · Done

## Where it runs

- **On `main` since 2026-12-22:** version 0.0.34, at `db22f15`, a fast-forward from `4cee9c7` approved by the maintainer («haz esa comprobacion tuporfavor, procede, apruebo»). CI green on all eight jobs, [run 51124060003](https://github.com/Danielrp551/team-os/actions/runs/51124060003), with the validator compared against `4cee9c7`:
  - the reader's and the guards' tests on Linux (Node 22 and 24) and Windows (Node 22);
  - the mod job on Linux and Windows, with Claude Code 2.1.354 in an empty configuration.
- **Before the merge,** the branch `hooks-f1` was green on the same eight jobs ([run 50980427269](https://github.com/Danielrp551/team-os/actions/runs/50980427269) at 0.0.33, [run 51123346805](https://github.com/Danielrp551/team-os/actions/runs/51123346805) at 0.0.34). The branch is deleted.
- **Roll back:** revert the seven commits `4cee9c7..db22f15`. The plugin goes back to 0.0.29, with no mod and no hooks; CI loses the mod job.

## What changed in behavior

- **In a session with team-os 0.0.33 and Claude Code 2.1.287 or later,** the mod runs before every Bash and PowerShell call:
  - in an adopted repository, staging everything is refused (TO-GIT-2): `git add -A` and `git add .` in their spellings, `git stage`, `git add *`, `git add -u` with no path, and `git commit -a`;
  - a command that cannot be read and holds `git` asks, saying why. That includes git run through a wrapper or a shell reading a pipe, which F2 reads;
  - outside an adopted repository, nothing acts yet;
  - a guard that fails refuses in an adopted repository, with how to turn team-os off for one folder, and lets the call pass elsewhere;
  - the status line `⚠ team-os: guards on` shows in an adopted repository. The engine draws the `⚠` and the plugin's name; the mod passes `guards on`.
- **CI** fails unless the mod loads, its guard has its failure handler, it calls nothing outside the session, and its tests ran and passed.
- **The spec's "Changes" table** records it.

## The reviews

- **The plan** was reviewed by a fresh reader before any code: 15 findings, recorded with what changed in `PLAN.md`.
- **The diff** was reviewed against the spec by a fresh reader (`review-code`, mode A), who also fuzzed the reader with 60,000 strings.
  - It found nothing severe: no hang, and no staging-everything command of the spec that passes.
  - Its ten findings were fixed in `e3e4d92`, each with a test that failed first. The main ones: the status line could refuse a command no guard concerns, there were false positives on Bash arrays, arithmetic and `[[ ]]`, and `git stage` and wrappers passed.

## What the interactive check found (2026-12-22)

The maintainer asked for the check to be run for him. It ran in a real interactive session on his laptop ([VERIFICATION](VERIFICATION.md)).

1. **The status line said the plugin's name twice:** `⚠ team-os: team-os: guards on`. The engine draws a plugin's line as `⚠ <plugin>: <text>`. Fixed in 0.0.34: the mod passes `guards on`.
2. **A hook's ask reaches the person in auto mode,** which the research could not verify. A control run without team-os ran the same command with no dialog.
3. **In auto mode, the dialog does not show the guard's reason.** It shows «Auto mode held this command for the server-side classifier to review». In manual mode it shows the reason with `[plugin:team-os]`. When Claude Code asks for a reason of its own, as for a variable or a `case`, its text wins in either mode. Open question for the maintainer.
4. **Claude Code writes into a plugin loaded with `--plugin-dir`:** a `.claude-plugin/types/` folder, which lists the MCP tools connected on that machine and carries its own `.gitignore`, and a `tsconfig.json` that points to it. Both are now in this repository's `.gitignore`.
5. **A refusal is attributed to two plugins:** «Permission to use Bash denied by plugins team-os, cc-plugin-privacy». The second is one of Claude Code's own plugins, as its debug log lists them. Why the engine names it is not verified, and it is not ours to change.

## What remains

- **The guard's reason in auto mode's dialog:** the maintainer decides what to do about it.
- **Declaration files for `lib/*.mjs`:** where Claude Code has written its types into the plugin, `claude plugin validate` also type-checks and warns that the adapter imports modules with no types (TS7016). A warning, not an error, and CI has no such folder; F2 can add the declarations.
- **For F2:**
  - read the commands carried by wrappers, `bash -c`, `powershell -Command`, `cmd /c` and a shell reading a pipe, which ask today;
  - read every global option of git;
  - a cache across calls, if the git commands' own time of 9 to 16 ms turns out to matter.
- **Accepted, as the spec says:** git aliases, scripts, and commands for another machine.
- **Not verified:** the folder a subagent's calls see.
