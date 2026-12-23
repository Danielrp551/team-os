# F2 · carried commands, skipping hooks, rewriting branches · Plan

## Scope

- **In:**
  - **Refuse once, then ask** (D-7, D-8). The mod remembers, for the session, each call it refused instead of asking. The first time, it refuses with the rule, the reason, and what to do. When the agent repeats the same call, it asks.
  - **Commands carried by another command** (AE22), read as if they ran directly:
    - `bash`, `sh`, `zsh`, `dash` or `ksh` with `-c "…"`, and a heredoc or here-string fed to one;
    - `powershell` or `pwsh` with `-Command`, `-c` or `-EncodedCommand`; a `-File` script is accepted risk, like any script (spec);
    - `cmd /c` and `cmd /k`, read by a small reader of cmd's own syntax;
    - `eval`, `Invoke-Expression` and `iex` with literal text;
    - the wrappers `env`, `sudo`, `doas`, `timeout`, `nohup`, `time`, `nice`, `ionice`, `chrt`, `taskset`, `stdbuf`, `command`, `builtin` and `exec`, with their own options, and `env -C <dir>` and `env NAME=value` applied;
    - at most four levels deep; a fifth is unreadable.
  - **Skipping hooks** (TO-GIT-5; AE5, AE6), which asks under D-8.
  - **Rewriting a branch** (TO-GIT-4; AE7 to AE13): forced pushes, deletions and mirrors.
  - **The contract change:** `company.sharedBranches` in `.team-os/adoption.json`. `adopt-repo` writes it from the instance's «Shared branches» declaration; the validator checks its shape.
  - PowerShell's spelling of all of the above (AE23), including `$env:HUSKY='0'; git commit`.
- **Out:**
  - Production commands: F3.
  - Edit, Write and NotebookEdit, credentials and the standard: F4.
  - The paths or branches that `xargs` and `find -exec` add, a shell reading a pipe, and `Start-Process` running git: they stay unreadable (AE24), so they are refused once, then asked.
  - Git aliases and wrapper scripts (`npm run`, `make`): accepted risk (spec).
- **Also fixes:** the reason of an unreadable command tells the agent how to write it so it can be read.
- **Visible result:**
  - In a throwaway adopted repository, a real session:
    - refuses `git push --force origin main` when `main` is shared, and `git push -f origin feature` naming `--force-with-lease`;
    - refuses `git commit --no-verify -m x` once, explaining TO-GIT-5, then asks when the agent repeats it;
    - refuses `bash -c "git add -A"` as if it ran directly.
  - Everything passes that F1 let pass.

## Assumptions checked

| Assumption | How it was checked | Holds |
|---|---|---|
| A module variable lives for the whole session | plugin-authoring skill (2.1.353): "the module's own variables start over" only on a reload | Yes. A reload empties the memory, which only means one more refusal |
| The reader returns a shell's heredoc as the run's `input`, and `export` as later runs' `env` | `readCommand` on `bash <<EOF … EOF` and `export HUSKY=0; git commit`, 2026-12-23 | Yes |
| PowerShell's `$env:X='0'` is a run whose first word is the assignment | `readCommand` on `$env:HUSKY='0'; git commit`, 2026-12-23 | Yes: argv `["$env:HUSKY=0"]`, dynamic. The guards read it as an assignment for the runs after it in the same scope |
| The current branch is in `<git dir>/HEAD` | git's documentation, gitrepository-layout; a `.git` file names the git dir with `gitdir:` | From the docs; the tests cover a folder, a worktree file and a detached HEAD |
| `-EncodedCommand` is base64 of UTF-16LE | PowerShell's `about_Pwsh` documentation | From the docs; a test decodes one made by `[Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes(…))` |

## Design for this phase

**Refuse once, then ask** (`lib/once.mjs`, used by `hooks/register.ts`).
- `createOnce(limit = 500)` returns `seen(key)`: false the first time a key comes, true after. It keeps the last `limit` keys.
- The key is the tool, the folder and the exact command text. A changed letter is a new call, refused once again.
- The guards still answer `ask`. Only the mod turns the first ask into a refusal, because only the mod knows the session.
- **The refusal's text** is the guard's reason, then: "If the person asked for this, or it must run exactly as written, tell them why, and run the same command again: they will be asked to confirm." For an unreadable command, the guard's reason also says how to write it so it can be read.

**Carried commands** (`lib/guards.mjs`, `lib/shell.mjs`).
- `carriedText(run)` returns `{ text, shell }` or a reason it cannot be read:
  - `-c` takes the next word as the script, and the words after it are its `$0` and arguments, not more script;
  - an `-EncodedCommand` value that is not valid base64 is unreadable;
  - a wrapper's own options are skipped by a table per wrapper, and an unknown option makes it unreadable.
- The carried text is read with `readCommand(text, shell)` and placed from the carrier's folder. Its runs are judged like any other, with the carrier's `env` added.
- **cmd's reader** (`readCmd` in `lib/shell.mjs`): words split on spaces and tabs, `"…"` quotes, `^` escapes, and `&`, `&&`, `||` and `|` as separators. `%NAME%` and `!NAME!` make a word dynamic. A parenthesis or a redirection keeps its word as data.

**Environment and assignments.**
- A run's `env` is its own assignments, plus the `export` before it (from the reader), plus PowerShell's `$env:NAME=value` before it in the same scope, plus `env NAME=value` when it is a wrapper.
- `GIT_CONFIG_COUNT` with `GIT_CONFIG_KEY_<n>` and `GIT_CONFIG_VALUE_<n>` adds to the command's `-c` list.

**Skipping hooks** (`judgeHooks`). It asks, naming TO-GIT-5, when one of these holds for that git command:
- the subcommand is `commit`, `push`, `merge`, `pull`, `rebase` or `am`, and an option is `--no-verify` or a prefix of it of at least `--no-v`;
- `git commit -n`, or `git am -n`, in a group of short flags too (`-nm`);
- `-c core.hooksPath=…`, any case of the key, on the command or through `GIT_CONFIG_*`;
- `HUSKY=0`, `LEFTHOOK=0` or `LEFTHOOK=false`, or `SKIP=` with a value.

It passes `push -n`, `merge -n`, `pull -n`, `rebase -n`, `commit --no-post-rewrite`, `HUSKY=1`, an empty `SKIP=`, and `git config core.hooksPath …` (AE6).

**Rewriting a branch** (`judgePush`, with `parsePush` in `lib/git-args.mjs`).
- **`parsePush`** reads the options and the words. The first word is the remote and the rest are refspecs. It knows the options that take a value (`--repo`, `-o`, `--push-option`, `--receive-pack`, `--exec`, `--recurse-submodules`). An unknown option makes the push unreadable.
- **A refspec** `[+]src[:dst]`:
  - its destination is `dst`, or `src` when there is no colon;
  - `HEAD`, or no refspec, is the current branch;
  - `refs/heads/` is removed;
  - an empty `src` is a deletion;
  - a `*` is a wildcard.
- **The current branch** is read from `<git dir>/HEAD`:
  - it is unknown when HEAD is detached;
  - it is also unknown when a `git switch`, `git checkout` or `git branch -m` ran earlier in the same command on that repository.
- **Shared** means it matches a name or a `*` pattern of `company.sharedBranches`.
  - When the file or the field is missing, nothing is shared.
  - The reason of a refusal then says so.
- **The answers,** in this order:
  1. `-n` or `--dry-run` passes.
  2. `--mirror` is refused, and so is a force together with `--all`, `--branches`, `--tags`, `--prune` or a wildcard (AE10).
  3. For each destination, a forced push or a deletion is refused when the destination cannot be known (AE13). A forced push is `--force`, `-f`, or a `+` refspec; a lease counts as forced. The reason asks the agent to name the branch.
  4. A forced push or a deletion to a shared branch is refused (AE7).
  5. A forced push without a lease to a branch that is not shared is refused, naming `--force-with-lease` (AE8). Here, a lease given together with `--force` does not count.
  6. Anything else passes (AE9). One refused refspec refuses the whole push (AE11).

**The contract.**
- `adoption.json`'s `company.sharedBranches` is a list of strings: names, and `*` patterns where `*` matches any text.
- `adopt-repo` copies it from the instance's «Shared branches» declaration.
- A new validator check, REP-10, fails when the field exists and is not a list of non-empty strings.
- An old `adoption.json` without the field stays valid.

## Changes by file

| File | Change |
|---|---|
| `plugins/team-os/lib/once.mjs` | New: the memory of refused calls |
| `plugins/team-os/lib/shell.mjs` | `readCmd` for cmd; `-c` script and arguments |
| `plugins/team-os/lib/git-args.mjs` | `parsePush`; the option tables of `push`, `merge`, `pull`, `rebase` and `am` for `--no-verify` and `-n` |
| `plugins/team-os/lib/where.mjs` | `branchOf(repo, io)`: the current branch from the git dir's `HEAD` |
| `plugins/team-os/lib/guards.mjs` | Carried commands and wrappers; environment; `judgeHooks`; `judgePush`; shared branches from `adoption.json`; reasons that say how to go on |
| `plugins/team-os/hooks/register.ts` | Refuse once, then ask |
| `plugins/team-os/hooks/guards.test.ts` | The adapter's refuse-once tests |
| `plugins/team-os/scripts/checks/repo.mjs`, `scripts/validate.mjs` | REP-10 |
| `plugins/team-os/skills/adopt-repo/references/repo-files.md`, `skills/adopt-repo/SKILL.md` | `company.sharedBranches` |
| `tests/hooks/*.test.mjs`, `tests/validator/*` | The tests below |
| `plugins/team-os/.claude-plugin/plugin.json` | Version 0.0.35 |
| `CHANGELOG.md`, `STATUS.md`, `docs/initiatives/hooks/` | The records of the phase |

It lands as three commits, reviewed in order:
1. The reader and the carried commands, with the refuse-once memory.
2. Skipping hooks and rewriting branches, with the contract and REP-10.
3. The records.

## Tests

| Test | Covers | Kind |
|---|---|---|
| `once.test.mjs`: the first call, the same call again, a changed letter, another folder, the limit dropping the oldest | D-7, D-8 | new |
| `guards.test.ts`: an ask refused first with the "run it again" text, then asked; an engine's deny under the second ask stays a deny; a refusal is never turned into an ask | D-7, D-8 | extended |
| `guards.test.mjs`, carried: each carrier and wrapper with `git add -A` refuses, and with `git add src/a.ts` passes; `bash -c 'git add -A' x y`; nested to four levels; a fifth unreadable; `env -C sub git add .` in sub; `timeout 10 git status` passes; `sudo -u x git add -A` refuses; an unknown wrapper option unreadable | AE22, AE23 | new |
| `guards.test.mjs`, cmd: `cmd /c "git add -A"`, `cmd /c "cd sub && git add ."`, `%X%` unreadable, `^&` as data | AE22 | new |
| `guards.test.mjs`, skipping hooks: every AE5 spelling asks TO-GIT-5; every AE6 spelling passes; `$env:HUSKY='0'; git commit`, `export SKIP=gitleaks; git commit`, `GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.hooksPath GIT_CONFIG_VALUE_0=/dev/null git commit` | AE5, AE6, AE23 | new |
| `guards.test.mjs`, pushes: each row of research §5 for pushes; shared by name and by `*`; no refspec on a shared current branch with `-f`; `HEAD:main`; `+feature`; `:main`; `--delete main`; `--mirror`; `-f --tags`; a lease with `--force`; a detached HEAD; `git switch x && git push -f`; a worktree's `.git` file; several refspecs with one refused; `-n` | AE7 to AE13 | new |
| `guards.test.mjs`: `adoption.json` missing or without the field: nothing shared, and the reason says so | AE7, spec | new |
| `validate` tests: REP-10 on a string, on a list with a number, on an empty string; passes without the field | contract | new |
| The F1 suites and the invented corpus | no regression | kept |

**Each guard is seen to fail** (TO-TST-2). With its check removed, the named tests fail:
- the push decision fails each of AE7, AE8, AE10 and AE13;
- the lease check fails AE9;
- `judgeHooks` fails AE5;
- each carrier fails its own row;
- the memory fails `once.test.mjs` and the adapter's rows.

## Risks

| Risk | Mitigation |
|---|---|
| Carried commands bring false refusals | The replay corpus runs before and after; a new refusal in it is either a real violation or a bug |
| An agent repeats a refused call without telling the person | The person still decides in the dialog; the agent's transcript already holds the reason |
| A forced push to a branch that is not shared is refused when the agent did not name a lease | The reason names `--force-with-lease`, which the agent can run at once. This is the rule, not friction to remove |
| The push table misses an option | An unknown option is unreadable, so it is refused once, then asked; never passed silently |
| cmd's reader is small | Anything it does not know makes the word data or the command unreadable |

## Independent review of this plan (2026-12-23, read-only)

A fresh reader found 13 gaps before any code. Each changed the design as follows; where the design above says otherwise, this section wins.

| Finding | What changed |
|---|---|
| `powershell -EncodedCommand` passes the quick reject, which looks only for `git`; Windows PowerShell's positional command was not read | The quick reject also lets an encoded PowerShell command through; the positional command is read for `powershell` and treated as a script file for `pwsh` |
| Re-reading a wrapper's joined words reads a commit message as commands | A wrapper slices its words and keeps their quoting; only real script strings are read again |
| More guarded subcommands in an unknown folder refuse `git -C "$r" pull` in a loop | An unknown folder makes a command unreadable only for staging, or for a push that forces or deletes |
| `@`, `heads/main`, a lease with a `+` refspec, `--prune`, `:` and `+:` were misjudged | Each is read as git does, and `--prune` is refused like `--mirror` |
| `cmd //c`, `cd /d`, `set X=0&&` | Read |
| A skipped-hook variable on a command that runs no hook asked; a subshell's `export` leaked; `unset` was ignored | Only the hooked subcommands read them; the reader keeps a subshell's exports inside it and honors `unset` |
| `time -p`, `sudo X=1`, `$env:PATH=…` holding `git`, `command -v`, `sudo -l`, `env -S` | Read; the ones that run nothing pass |
| `bash -c -- 'x'`, `-Eeuc`, `iex -Command` | The script is the first word after the options |
| `eval "cd x"` moves the folder, `bash -c` must not | Carried commands are expanded into steps before folders are worked out: evaluators in place, shells in their own scope |
| A branch change by `git rebase a b` or `gh pr checkout`; `git checkout -- file` is not one; `"$(git branch --show-current)"` | Read; the substitution counts as the current branch |
| In `claude -p` "run it again" invites a loop; a subagent shares the key; a query uses up the refusal | The refusal says to stop if refused again; the key holds the agent id; only a real call (with a `tool_use_id`) uses up the refusal |
| An old `adoption.json` has no shared branches, silently | REP-10 warns; `adopt-repo` copies them when it runs again; a wrong type guards nothing and says so |
| F1's tests expected asks for commands F2 reads; an adapter test passed without trying a second call | Updated; the adapter's tests repeat the call |
