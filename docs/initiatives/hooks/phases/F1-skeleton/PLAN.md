# F1 · skeleton · Plan

## Scope

- **In:**
  - The reader of both shells, for the subset the guards need:
    - words and quotes, separators and comments;
    - redirections, heredocs and here-strings;
    - assignments before a command;
    - `$( … )` and backticks, read as the commands they run;
    - PowerShell's blocks and parentheses;
    - the folder changes.
  - Which repository a command acts on, and whether it is adopted.
  - The staging guard (TO-GIT-2).
  - Unreadable commands, which ask (D-2).
  - The mod: one `tool.check` hook on Bash and PowerShell, with a failure handler that knows whether the repository is adopted, and the status line of D-6 in adopted repositories.
  - CI that loads the mod and fails when a check would pass on nothing.
  - A replay harness in the repository, run on the maintainer's private corpus.
- **Out:**
  - Strings carried by another program (`bash -c "…"`, `powershell -Command "…"`, `cmd /c`, a heredoc fed to a shell) and wrappers (`env`, `sudo`, `timeout`): F2. Until then, one that holds `git` is unreadable, so it asks.
  - Git's global options other than `-C`, `-c`, `--git-dir`, `--work-tree`, `-p`, `-P`, `--no-pager`, `--bare` and `--no-optional-locks`. In F1, any other global option makes the command unreadable.
  - Caching by modification time: every call reads its files again. The replay measures whether that fits the budget.
  - Edit, Write and NotebookEdit: F4, with the standard guard.
  - The status line outside adopted repositories: F4 (AE30's second half).
- **Also fixes:** nothing.
- **Visible result:**
  - In a throwaway adopted repository, a session refuses `git add -A` through Bash and through PowerShell, and lets `git add src/a.ts` and Claude Code's usual commit pass.
  - In the maintainer's interactive session, the status line reads `team-os: guards on`.
  - CI fails if the module does not load, if a hook has no failure handler, or if the check found nothing to check.

## Assumptions checked

| Assumption | How it was checked | Holds |
|---|---|---|
| A hooks module in TypeScript can import a plain `.mjs` file of the same plugin | A throwaway mod whose `register.ts` imports `../lib/judge.mjs`, under `claude plugin test` on 2.1.354 | Yes: the hook decided with the imported function |
| `claude plugin test` runs tests outside the mod's folder | The same tests in another folder | No: it needs `hooks/hooks.json` in that folder. The adapter's tests live in `plugins/team-os/hooks/` and travel with the plugin |
| A test can answer the mod's calls on `$` | `on('session.cwd', () => ({ value: 'C:\\repo' }))`, as the bundled examples answer `ui.open` | Yes. A plain string does not work, and `next(e)` at `tool.check` needs an answer beneath it |
| `$.fs` can tell a file from a folder from nothing | The mods lab (research §3): `$.fs.stat` returned `kind: "file"`; the types list `read`, `stat`, `exists`, `list` | In part: a folder and a missing path are checked in F1's real-session run before the phase is delivered |
| `$.ui.status` pins one line per plugin under the prompt | The type declarations of 2.1.353: "Pins `text` as this plugin's status line under the prompt … One per plugin; `undefined` removes it" | From the docs. That the line shows is the maintainer's interactive check |
| A hook's ask is a refusal in `claude -p` | Research §2 | Yes |
| A person can turn a plugin off for one folder | `enabledPlugins`, valid in "any file" (code.claude.com/docs settings reference, consulted 2026-12-21) | Yes: `.claude/settings.local.json` |

## Design for this phase

**The reader** (`lib/shell.mjs`). `readCommand(text, shell)` returns `{ steps, errors }`.
- **A step** is one of:
  - a folder change `{ kind: 'cd', to, push, pop, back, dynamic }`;
  - a simple command `{ kind: 'run', argv, dynamic, globbed, env, input }`;
  - a scope `{ kind: 'scope', steps }`, for a subshell or a PowerShell block.
- **`argv`** holds each word after quotes are removed. `dynamic[i]` is true when word `i` holds an expansion, and `globbed[i]` when it holds an unquoted `*`, `?` or `[` that Bash expands before the program sees it. `env` holds the assignments before the program, and `input` a heredoc's or here-string's text.
- **`$( … )` and backticks** are read as commands in their own right. Their steps come before the command whose word holds them, because the shell runs them first. The word is dynamic.
- **Heredocs:**
  - The body starts after the newline that ends the line holding `<<`. The rest of that line still runs, and several heredocs on one line are read in order.
  - `<<-` strips leading tabs before matching the delimiter.
  - With a quoted delimiter, the body is data.
  - With an unquoted one, its `$( … )` and backticks are read as commands, because the shell runs them.
  - A missing delimiter is an error.
- **A pipeline or `&`** puts each of its commands in its own scope, so a `cd` inside one does not move the commands after it.
- **Bash specifics:**
  - `'…'`, `"…"` honoring `\` before `$`, `` ` ``, `"`, `\` and a newline, and `$'…'`;
  - the separators `;`, `&&`, `||`, `|`, `|&`, `&` and a newline;
  - `#` at the start of a word;
  - a backslash before a newline;
  - redirections, which take their target;
  - the reserved words at the start of a command, which are skipped;
  - `( … )` as a subshell.
- **PowerShell specifics:**
  - `'…'` with `''`, `"…"` with the backtick, and `@'…'@` and `@"…"@`;
  - a backtick before a newline, `#` and `<# … #>`;
  - the separators `;`, `|`, `&&`, `||` and a newline;
  - `{ … }`, `( … )` and `$( … )` outside quotes, which open a scope, so `ForEach-Object { git add -A }` is read;
  - `&` or `.` at the start of a command, which are skipped;
  - after `--%`, the text up to the next newline or `|` is split on spaces;
  - `$env:NAME = 'value'`, recorded for the commands after it.
- **The program's name** loses its folder and `.exe`, `.cmd` or `.bat`, and is compared in lowercase.
- **Errors** name what could not be read: an unclosed quote or parenthesis, a heredoc or here-string with no end, or a text over 128 KiB, counted as UTF-8 bytes.

**git's arguments** (`lib/git-args.mjs`). `parseGit(argv)` returns `{ sub, opts, paths, cd, unreadable }`.
- It strips the F1 global options: `-C` (repeated ones chained), `-c` (also attached: `-ck=v`), `--git-dir`, `--work-tree`, `-p`, `-P`, `--no-pager`, `--bare` and `--no-optional-locks`. Any other word before the subcommand that starts with `-` makes the command unreadable.
- For `add` and `commit` it expands combined short flags (`-qa`, `-fA`, `-am x`, `-mfix`). It reads long options exactly, or as a prefix: a prefix of a guarded option counts as that option, because git either takes it or refuses it as ambiguous. It knows which options take a value, so a message is never read as flags. After `--`, every word is a path.

**Where** (`lib/where.mjs`). It owns every path rule, so `node --test` covers them on every machine.
- **The `io`** has two functions, `kind(path)`, which answers `'file'`, `'dir'` or `null`, and `read(path)`. The mod builds it on `$.fs.stat` and `$.fs.read`; the tests pass a fake one.
- **Paths:**
  - A path is in Windows form when it starts with a drive letter.
  - When the session's folder is in Windows form, `/c/x` and `/cygdrive/c/x` become `C:/x`, and folders are compared without case.
  - Otherwise, case counts.
  - `~`, a home folder, and `popd` on an empty stack give an unknown folder.
- **`folderOfEach(steps, start, io)`** gives each simple command its folder.
  - A `cd` is assumed to succeed. When its target does not exist, the command after it is judged in both folders, and the most restrictive answer wins.
  - `cd -` returns to the folder before.
  - `cd "$(git rev-parse --show-toplevel)"` goes to the repository's root.
  - Any other dynamic `cd` gives an unknown folder.
  - `git -C` joins the folder for that command only, and `GIT_DIR` or `GIT_WORK_TREE` in a command's environment make it unreadable.
  - A `git init` or `git clone` earlier in the same command makes its folder a new repository that is not adopted.
- **`repoOf(folder, io)`** walks up to the nearest `.git`, a folder or a file.
- **`isAdopted(root, io)`:**
  - `AGENTS.md` missing means not adopted;
  - `AGENTS.md` present but unreadable means unknown;
  - otherwise, `findBlock` of `lib/repo.mjs` decides: a begin marker outside fenced code, then an end marker.

**The guards** (`lib/guards.mjs`). `judgeShell(text, shell, start, io)` returns `{ answer, rule, reason, startAdopted }`, the most restrictive across simple commands.
- **Staging** (AE1 to AE4), in adopted repositories:
  - `git add` with `-A` or `--all` refuses, unless `-n` or `--dry-run` is there.
  - So does `git add` with a path that is `.`, `./`, `:/`, `:(top)` or `..`, or that resolves to the repository's root, or a `*` that the shell does not expand. `-p`, `-i` and `-e` ask nothing, because a session cannot drive them. `-N` with such a path refuses.
  - `git add -u` or `--update` with no path refuses.
  - `git commit` with `-a` or `--all` refuses.
- **Unreadable** (AE24), in an adopted repository, or when the folder is unknown and the session's repository is adopted, asks when the unread part holds `git` as a word. A word here means `git` not preceded by a letter, a digit, `_`, `-` or `.`, and not followed by a letter, a digit, `_` or `-`. So `github`, `.gitignore`, `gitleaks` and `digit` are not it.
- **Every reason** starts with the rule id and ends with what to do instead.

**The mod** (`hooks/register.ts`):
- one `tool.check` hook on `Bash` and `PowerShell`;
- it reads `$.session.cwd()`, builds the `io`, and calls `judgeShell`;
- refuse returns `{ decision: 'deny', reason }`; ask returns `{ decision: 'ask', reason }`, unless `next(e)` already denies; pass returns `next(e)`;
- **its `.catch`** reads the session's folder and the adoption of its repository again, on that minimal path alone:
  - when the repository is adopted, or its adoption cannot be known, it refuses, naming the guard and how to turn team-os off for one folder (`enabledPlugins` in `.claude/settings.local.json`);
  - when it is not adopted, it returns the engine's verdict;
- on each call, it sets `$.ui.status('team-os: guards on')` when the session's repository is adopted, and clears it otherwise. No event reports a change of folder, so the line follows at the next call.

**CI.** A new job on `ubuntu-latest` installs Claude Code 2.1.354 with npm and runs `tests/hooks/check-mod.mjs` with an empty `CLAUDE_CONFIG_DIR`. The script serves the core's CI only, so it stays outside the plugin. That script:
- runs `claude plugin validate plugins/team-os`, and fails unless the output lists at least one `tool.check` registration, every registration is a "gating hook with .catch", and none lacks one;
- runs `claude plugin test plugins/team-os`, and fails unless it ran at least one test and all passed.

The validator job also runs `node --test "tests/hooks/*.test.mjs"`.

**The replay harness** (`tests/hooks/replay.mjs`).
- **Input:** a JSONL file of `{ tool, command }` lines, in session order.
- **What it does:**
  - It carries the session's folder from one command to the next, as the Bash tool does.
  - It treats a given folder as an adopted repository.
  - It remembers the repositories created by `git init` or `git clone` in earlier commands.
- **What it prints:** only counts (refused, asked, unreadable, passed) and the decision times, after a warm-up of 50 calls.
- **The corpus** is extracted from the maintainer's transcripts by a command written in this plan's Verification, and stays on his laptop.

## Changes by file

| File | Change |
|---|---|
| `plugins/team-os/lib/shell.mjs` | New: the reader of both shells |
| `plugins/team-os/lib/git-args.mjs` | New: git's F1 global options, `add` and `commit` |
| `plugins/team-os/lib/where.mjs` | New: paths, the folder of each command, repository, adoption |
| `plugins/team-os/lib/guards.mjs` | New: staging, unreadable commands, the most restrictive answer |
| `plugins/team-os/hooks/hooks.json` | New: `{ "modules": ["./register.ts"] }` |
| `plugins/team-os/hooks/register.ts` | New: the mod |
| `plugins/team-os/hooks/guards.test.ts` | New: the adapter's tests, for `claude plugin test` |
| `tests/hooks/check-mod.mjs` | New: the CI check of the mod, which fails on an empty result |
| `tests/hooks/*.test.mjs`, `tests/hooks/replay.mjs` | New: the reader's, the paths' and the guards' tests, and the replay harness |
| `tests/validator/source.test.mjs` | Extended: the mod calls no `$.process`, `$.http`, `$.fs.write`, `remove`, `rename` or `copy`, and no `fetch` |
| `.github/workflows/validate.yml` | The mod job, and the hooks' tests in the validator job |
| `plugins/team-os/.claude-plugin/plugin.json` | Version 0.0.30 |
| `docs/decisions/0032-*.md` | New: the reader of our own, against vendoring a parser (D-5), so it is not asked again |
| `CHANGELOG.md`, `STATUS.md`, `docs/initiatives/hooks/` | The records of the phase |

It lands as two commits, reviewed in order: the pure reader and the guards, then the mod, CI and the status line.

## Tests

Each test seeds its case and asserts the exact answer and rule.

| Test | Covers | Kind |
|---|---|---|
| `shell.test.mjs`: each feature of each lexer listed in the design, one test per group, PowerShell blocks included | the reader, AE21, AE23 | new |
| `git-args.test.mjs`: global options, combined flags, prefixes, values, `--` | AE1 to AE4 | new |
| `where.test.mjs`: Windows and POSIX forms, `/c/x`, `~`, `cd -`, `popd` on an empty stack, a pipeline's `cd`, a `cd` to a missing folder, `git -C` after `cd`, repeated `-C`, `rev-parse --show-toplevel`, `git init` in the command, a nested repository, a worktree's `.git` file, `AGENTS.md` missing, unreadable, fenced or with no end marker | AE25 to AE27 | new |
| `guards.test.mjs`, staging refused: `-A`, `--all`, `--al`, `-fA`, `-A src/`, `.`, `./`, `:/`, `:(top)`, `..`, the root by path, a quoted `*`, `-N .`, `-u` with no path, `git add "."`, `commit -a`, `--all`, `-am x`, `-qa`, `-a -m x` | AE1 to AE3 | new |
| `guards.test.mjs`, staging passes: a path, `-u src/`, a shell-expanded `src/*.ts`, `-p`, `-p .`, `-i`, `-- -A`, `-n -A`, `-An`, `-n .` | AE4 | new |
| `guards.test.mjs`, data passes: `echo "git add -A"`, `grep -- "git add -A" f`, a quoted heredoc to `cat`, a comment, `git log --grep "add -A"`, `git commit -m "-a"`, and Claude Code's usual `git commit -m "$(cat <<'EOF' … EOF)"` | AE21 | new |
| `guards.test.mjs`, run inside: `git commit -m "$(git add -A)"` and an unquoted heredoc whose body runs `$(git add .)` refuse | AE21, AE22 in part | new |
| `guards.test.mjs`, PowerShell: the refused and passing cases above in its spelling, `ForEach-Object { git add -A }`, `(git add .)`, `& git add -A`, `git.exe add -A`, `--%` | AE23 | new |
| `guards.test.mjs`, unreadable asks: an unclosed quote, `git add $FILES`, a dynamic program, `bash -c "git add -A"`, `git --exotic add .`, `GIT_DIR=x git add .`, 128 KiB and one byte over; and `github`, `.gitignore`, `gitleaks` in unread text do not ask | AE24 | new |
| `guards.test.mjs`, an invented corpus of 60 safe commands from common work: none refused or asked; mean time printed, and asserted under a generous 50 ms | NFR | new |
| `guards.test.ts` (`claude plugin test`): a refusal; an ask under an engine's deny stays a deny; a pass keeps the engine's verdict; the status line set in an adopted folder and cleared outside; a guard that throws in an adopted folder refuses with the recovery text; a guard that throws outside one keeps the engine's verdict; `AGENTS.md` unreadable refuses | AE28, AE30 | new |
| `check-mod.test.mjs`: the script fails on a copy of the mod with one `.catch` removed, on a module that does not parse, and on a mod with no tests; it passes on the real one. It needs `claude` on the path, so it runs in the mod job | AE29 | new |
| `source.test.mjs`: the scanners catch a planted `$.process.run` and `$.fs.write` in a `.ts` file | NFR | extended |

**Each guard is seen to fail** (TO-TST-2). With its check removed, the named tests fail:
- the staging check fails the refused rows;
- the adoption check fails AE25 to AE27;
- quote removal fails `git add "."`;
- comments, heredocs, the `--` rule, subshell scope, `-C` and `$( … )` each fail their own rows;
- the `.catch` fails the throwing rows of `guards.test.ts`.

## Risks

| Risk | Mitigation |
|---|---|
| The phase is still large | Two commits reviewed in order. The cache, most global options, carried strings and wrappers wait for F2 |
| A failure in the minimal path of the `.catch` refuses every call | That path reads one folder and one file. Its tests cover a missing, an unreadable and a fenced `AGENTS.md`; the replay runs it on 994 commands |
| Reading files on every call exceeds 10 ms | The replay and the real-session debug log measure it. If it does, F2 adds the cache |
| Auto mode's classifier refuses a run of tests whose strings look like bypasses | The tests hold strings and run nothing. If a run is refused, the maintainer runs it; it is never worked around |
| The subagent's folder | Not verified (research). F5's real-session check runs a subagent |

## Independent review of this plan (2026-12-21, read-only)

| Finding | What changed |
|---|---|
| 1. Claude Code's usual commit, `-m "$(cat <<'EOF' … EOF)"`, would ask on every commit | `$( … )` and backticks are read as commands in F1, so a quoted heredoc to `cat` is data. Tests for it, and for `$(git add -A)` inside a message |
| 2. The `.catch` cannot know whether the repository is adopted, and refusing when unknown stops every call | Only Bash and PowerShell are registered. The `.catch` reads the adoption again on a minimal path and refuses only when it is adopted or unknown. Missing and unreadable `AGENTS.md` are told apart, and tested |
| 3. Too large for one sitting | The cache, most global options and Edit/Write moved out. Two commits |
| 4. No tests for the reader itself | `shell.test.mjs` per lexer feature, and the dry-run and patch cases settled |
| 5. PowerShell blocks hide commands | `{ }`, `( )` and `$( )` open a scope; `--%` ends at a newline or `\|` |
| 6. The CI check could pass on nothing | `check-mod.mjs` asserts registrations and tests were found, and its own test seeds a missing `.catch` |
| 7. The status line is unverified, and half of AE30 had no phase | Its doc is cited; the maintainer's interactive check is a named step; AE30's second half is in F4 |
| 8. Windows paths had two owners and no test | `where.mjs` owns them, with tests for each form |
| 9. The `io` contract was not checked against `$.fs` | `io` is `kind` and `read`; a folder and a missing path are checked in the real-session run |
| 10. Folder rules a builder would guess | Each rule is stated, and the common ones tested |
| 11. Heredoc rules | Each is stated, and tested |
| 12. The unit of 128 KiB, and what "holds `git`" means | UTF-8 bytes; a word-boundary rule, with tests for look-alikes |
| 13. The replay could not be reproduced | The harness is in the repository; only the corpus stays private |
| 14. Verification rows without an exact result | Rewritten with the exact answer, the rule and the level |
| 15. Drift from the design and the rules | design.md's rollout and criterion ids fixed; ADR 0032 for the reader; the source scanner covers the `.ts` mod |
