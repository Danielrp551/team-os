# F2 · carried commands, skipping hooks, rewriting branches · Done

## Where it runs

- **On `main` since 2026-12-23:** version 0.0.36, at `44bb4cb`, a fast-forward from `5daa401` approved by the maintainer («apruebo,rpcoede»). CI green on all eight jobs, [run 51438652163](https://github.com/Danielrp551/team-os/actions/runs/51438652163).
- **Before the merge,** the branch was green on the same jobs ([run 51428959392](https://github.com/Danielrp551/team-os/actions/runs/51428959392) at 0.0.35, [run 51431858100](https://github.com/Danielrp551/team-os/actions/runs/51431858100) at 0.0.36), and is deleted.
- **Roll back:** revert the four commits `5daa401..44bb4cb`. The plugin goes back to 0.0.34, F1's guards only.

## What changed in behavior

In a session with team-os 0.0.35, in an adopted repository:

- **Refuse once, then ask** (D-7, D-8). A call a guard would ask about is refused the first time, with the reason, what to do, and how the person can still allow it. When the agent repeats the same call, the person is asked. A query asks and uses nothing up.
- **Commands carried by other commands are read** as if they ran directly (AE22):
  - `bash -c` and its kin, a heredoc to a shell, PowerShell's `-Command`, `-EncodedCommand` and Windows PowerShell's positional command, `cmd /c`, `eval`, `iex` and `Invoke-Expression`;
  - fourteen wrappers with their own options, `env -C`, `env -S` and assignments included;
  - `eval` and `iex` move the folder for the commands after them; a shell's `-c` does not.
- **Skipping hooks asks** (TO-GIT-5): `--no-verify` in every subcommand that has it, `git commit -n`, `git am -n`, `core.hooksPath` on the command, `HUSKY=0`, `LEFTHOOK=0` and `SKIP=`.
- **Rewriting a branch is refused** (TO-GIT-4):
  - a force or a deletion of a shared branch, a lease included;
  - a force without a lease anywhere, naming `--force-with-lease`;
  - `--mirror`, `--prune`, and a force with every branch, every tag or a wildcard;
  - a forcing push whose branch cannot be known.
- **Shared branches** come from `company.sharedBranches` in `.team-os/adoption.json`, which `adopt-repo` copies from the instance. The validator errs on a wrong type (REP-09) and warns when the field is missing (REP-10).
- **An unreadable command's reason** says how to write it so it can be read.

## The reviews

- **The plan** was reviewed by a fresh reader before any code: 13 findings. All were taken into the design; the main ones are below.
  - `powershell -EncodedCommand` would have passed unread, because the quick reject looked only for `git`.
  - Wrappers would have joined their words and read a commit message as commands.
  - Guarding more subcommands in an unknown folder would have refused `git -C "$r" pull` in a loop.
  - `@` and `heads/main` as a destination, a lease with a `+` refspec, `--prune` and `+:` were missed.
  - `cmd //c`, `cd /d`, and `time -p` were misread.
  - The reader let a subshell's `export` leak and ignored `unset`.
  - A query could have used up the first refusal.
- **The diff** was reviewed by a fresh reader, who also fuzzed `judgeShell` with 120,000 random strings in each shell. 12 findings, all fixed in this phase, each with a test that failed first:
  - **a common form got past every guard:** `bash -euo pipefail -c 'git add -A'`, because `-o` inside a cluster did not take its value;
  - `git add '**'`, `':/*'` and an exclude alone stage the whole tree, and passed. This predates F2;
  - `Start-Process git …` passed, where the plan said unreadable;
  - a variable beside a shared branch hid the refusal behind an ask;
  - an ask named only one guard when two asked;
  - false refusals after `git rebase -X theirs …` or `git checkout .`, and false asks on `bash --version`, `bash -n`, `exec bash -l` and `git push --no-tags`;
  - a variable set inside `cmd /c` or `pwsh -c` leaked out of it;
  - **inputs that threw,** so the mod would have refused them as a failure: `find . -exec` with no command, and names like `constructor`;
  - `sudo -k git …`, `cmd /c "call git …"` and `git stash branch` were missed.
- **Left as friction to measure, not fixed:**
  - `BRANCH=$(git branch --show-current); git push --force-with-lease origin "$BRANCH"` asks, where the inline substitution passes;
  - `bash -c "git log --since=$D"` asks, because the script holds a variable.

  Neither appeared in the replay.

## Found along the way

1. **The mod's test harness answers a missing file differently from a session.** A test's stub that throws is skipped, so the mod sees "no implementation", not `ENOENT`, and its `.catch` refused the call. The tests now give every file the guards read. In a real session a missing file reads as missing: the F1 and F2 runs read a repository with and without `adoption.json`.
2. **Haiku repeated a refused call on its own** in the real session, because the prompt asked it to run the command exactly as written. That is the case D-8 allows. In an interactive session, the repeat shows the person the dialog.
3. **The first tests were written after the code in this phase,** not before. Each guard was then seen to fail with a mutation, and one test that could not fail was rewritten. The fixes from the diff's review went test first. In the end, 32 mutations were each caught.

## What remains

- **For F5:** the interactive check of the repeat's dialog in auto mode, and `adopt-repo`'s guide to the refuse-once flow.
- **Accepted risk,** recorded in the spec: with `push.default` set to `upstream` or `matching`, a bare forcing push is judged against the current branch; git aliases; scripts; commands for another machine.
- **Not verified:** the folder a subagent's calls see.
