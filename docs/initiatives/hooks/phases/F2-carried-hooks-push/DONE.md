# F2 · carried commands, skipping hooks, rewriting branches · Done

## Where it runs

- **On the branch `hooks-f2`,** version 0.0.35, waiting for the maintainer to approve the merge.
- **Roll back:** revert the phase's commits. The plugin goes back to 0.0.34, F1's guards only.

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
- **The diff** has not had a fresh reader yet.

## Found along the way

1. **The mod's test harness answers a missing file differently from a session.** A test's stub that throws is skipped, so the mod sees "no implementation", not `ENOENT`, and its `.catch` refused the call. The tests now give every file the guards read. In a real session a missing file reads as missing: the F1 and F2 runs read a repository with and without `adoption.json`.
2. **Haiku repeated a refused call on its own** in the real session, because the prompt asked it to run the command exactly as written. That is the case D-8 allows. In an interactive session, the repeat shows the person the dialog.
3. **The tests were written after the code in this phase,** not before. Each guard was then seen to fail with a mutation, and one test that could not fail was rewritten.

## What remains

- **A fresh reader of the diff,** before the merge.
- **For F5:** the interactive check of the repeat's dialog in auto mode, and `adopt-repo`'s guide to the refuse-once flow.
- **Accepted risk,** recorded in the spec: with `push.default` set to `upstream` or `matching`, a bare forcing push is judged against the current branch; git aliases; scripts; commands for another machine.
- **Not verified:** the folder a subagent's calls see.
