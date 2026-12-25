# Spec: the hooks

Living document. It describes visible behavior only. When the implementation could change without anyone noticing, the detail belongs in `design.md`.

## Problem

Some actions cannot be undone once they happen: staging every file, a commit that skipped its hooks, a force push to a shared branch, a production command, a quiet edit to the standard. pre-commit and CI see them after the fact, and review later still. Seven rules name a hook as their guard and two decisions promise one, but no hook exists ([`STATUS.md`](STATUS.md) §0).

## Who it is for

- **Every person of an adopting company who works with Claude Code**, including those who never write code.
- **The company's owner of the standard**, who wants a rule change to go through `amend-standard`.
- **The maintainer of the core.**

## Success criterion

The six criteria of [`STATUS.md`](STATUS.md) §0, written before measuring. In short:
- every guard in scope works in a real session on both shells;
- the replay of this repository's sessions refuses no safe call;
- a guard that breaks refuses;
- the guards act only where the team-os block is, except as open question 2 decides;
- each call is decided in under 10 ms on average;
- each rule names its hook.

## How the guards act

- **When.** Before each call to the Bash, PowerShell, Edit, Write or NotebookEdit tools, in a Claude Code session of version 2.1.339 or later with the team-os plugin enabled. That includes a subagent's calls.
- **Three answers:**

  | Answer | What happens |
  |---|---|
  | **Refuse** | The call does not run. The agent reads the rule id, why, and what to do instead |
  | **Ask** | The first time in the session, the call is refused with the rule, the reason and what to do, because in auto mode the dialog shows Claude Code's own text and the agent never receives an ask's reason (F1's interactive check, 2026-12-22). When the agent repeats the same call, the person decides in Claude Code's permission dialog (D-7, D-8). Auto mode's classifier cannot answer it, and a rule the person saves from the dialog does not silence it: a hook's ask "is a person's … No classifier's allow settles it … a narrower rule the person saves … settles nothing while the hook asks" (type declarations of Claude Code 2.1.353). Where nobody can be asked, as in `claude -p`, it is a refusal |
  | **Pass** | Nothing visible |

  When several guards answer one call, the most restrictive answer wins: refuse, then ask, then pass. An ask names every guard that asked.
- **Language.** Every reason is in English, like all agent-facing content ([ADR 0009](../../decisions/0009-write-agent-facing-content-in-english.md)). The agent explains it to the person in their language.
- **Which repository a command acts on.**
  - It starts from the session's current folder.
  - The folder changes with every `cd`, `pushd`, `popd`, `Set-Location`, `Push-Location` or `Pop-Location` earlier in the same command.
  - Inside a subshell `( … )`, a change ends with the subshell.
  - `git -C <dir>`, `--git-dir` and `--work-tree` change it for that git command only.
  - The repository is the nearest folder upward that holds `.git`, whether `.git` is a folder or a file, as in a worktree or a submodule. So a repository nested inside an adopted one is its own repository.
  - A `git init` or `git clone` earlier in the same command makes its folder a new repository that is not adopted.
  - When the folder cannot be known, as with `cd $DIR` or `cd -` at the start of a command, the commands after it are unreadable (AE24).
  - On Windows, `/c/x` and `C:\x` are the same folder, and folder names are compared without case.
- **Adopted.** A repository is adopted when the `AGENTS.md` at its root holds the team-os block: a begin marker outside fenced code, then an end marker. It is the same definition the validator uses (`lib/repo.mjs`). Placeholders left in the block do not change that.
- **What a guard reads.**
  - The repository's team-os block.
  - Its `.team-os/adoption.json`.
  - The current branch, from git's files.
  - It needs no network and no private instance.
  - When `adoption.json` is missing or cannot be read, the guards use what the core alone defines: no shared branch and no production command. The reason of any answer then says that the file is missing or unreadable.
- **Commands, not text.** A guard reads each simple command and its arguments, after the shell removes quotes. So `git add "."` stages everything, and quoting does not hide a flag. A word is data when it is part of another argument's value or another program's input:
  - a commit message (`-m`, `--message`, `-F`, `--file`);
  - an argument of `echo`, `printf`, `grep` or any program that is not guarded;
  - a comment;
  - a heredoc or here-string read by a program that is not a shell.
- **Commands carried by another command** are read as if they ran directly:
  - `bash`, `sh`, `zsh` or `dash` with `-c "…"`, and a heredoc fed to one of them;
  - `$( … )` and backticks;
  - `powershell` or `pwsh` with `-Command "…"`, `-c "…"` or `-EncodedCommand`;
  - `cmd /c "…"`;
  - `Invoke-Expression` or `iex` with a literal string;
  - `env`, `sudo`, `timeout`, `nohup`, `time`, `nice`, `command`, `exec`, and PowerShell's `&`;
  - a program named by its path or with `.exe` or `.cmd`, such as `/usr/bin/git` or `git.exe`.

  Arguments that only exist when the command runs are unreadable (AE24): `xargs`, `find -exec`, a variable or a substitution where a guard needs the value. Commands for another machine are out of scope: `ssh`, `docker exec`, `wsl`.
- **What the guards are not.** They catch a cooperating agent's mistakes. They are not a security barrier against someone set on getting past them. Claude Code's documentation says the same of its own permission rules.
- **When a person needs what a guard refuses.** They run the command themselves, with Claude Code's `!` prefix or in their own terminal.

## Acceptance criteria

The spellings the git guards must catch, and the look-alikes they must leave alone, are the table in [`research.md`](research.md) §5. That table, the PowerShell cases below, and the replay corpus are the guards' test set.

**Staging everything (TO-GIT-2).** The rule says changes "MUST be staged by explicit path".

| ID | Given | When | Then | Covered by |
|---|---|---|---|---|
| AE1 | An adopted repository | `git add` with `-A` or `--all` in any spelling, with or without a path | **Refused**, naming TO-GIT-2 and `git add <path>` | `guards.test.mjs` «AE1, AE2»; the real-session run of F1 |
| AE2 | The same | `git add` whose path is `.`, `./`, `:/`, `:(top)`, `..`, `*` quoted or not, or the folder the command runs in; `git add -u` with no path; any of these through `git stage` | **Refused**, as AE1 | `guards.test.mjs` «AE1, AE2», «review of F1» |
| AE3 | The same | `git commit -a` in any spelling, unless with `--dry-run` | **Refused**, naming TO-GIT-2 | `guards.test.mjs` «AE3» |
| AE4 | The same | `git add src/a.ts`, `git add -u src/`, `git add src/*.ts` expanded by the shell, `git add -p`, `git add -- -A`, `git add -n -A` | Passes | `guards.test.mjs` «AE4» |

**Skipping hooks (TO-GIT-5).** The rule allows it when the person asks for that one commit, so the guard asks.

| ID | Given | When | Then | Covered by |
|---|---|---|---|---|
| AE5 | An adopted repository | `git commit`, `push`, `merge`, `pull`, `rebase` or `am` skips hooks for that command: `--no-verify` in any spelling, `git commit -n`, `git am -n`, `-c core.hooksPath=…` on that command, `HUSKY=0`, `LEFTHOOK=0`, or `SKIP=` with a value | **Asked**, naming TO-GIT-5 | `guards-f2.test.mjs` «AE5»; the real-session runs of F2 |
| AE6 | The same | `git push -n`, `git merge -n`, `git commit --no-post-rewrite`, `HUSKY=1`, an empty `SKIP=`, or `git config core.hooksPath .githooks` | Passes | `guards-f2.test.mjs` «AE6» |

**Rewriting a branch (TO-GIT-4).** Shared branches are the names and `*` patterns the company declares, on any remote.

| ID | Given | When | Then | Covered by |
|---|---|---|---|---|
| AE7 | A push whose destination is a shared branch | It forces in any spelling, a lease included, or deletes the branch | **Refused**, naming TO-GIT-4 | `guards-f2.test.mjs` «AE7»; the real-session runs of F2 |
| AE8 | A push whose destination is not shared | It forces without a lease: `-f`, `--force`, a `+` refspec, or a lease together with `--force` | **Refused**, naming `--force-with-lease` | `guards-f2.test.mjs` «AE8» |
| AE9 | The same | `--force-with-lease`, with or without an expected value or `--force-if-includes` | Passes | `guards-f2.test.mjs` «AE9»; the real-session run of F2 |
| AE10 | Any push in an adopted repository | `--mirror`, or a force with `--all`, `--tags` or a wildcard refspec | **Refused**, naming TO-GIT-4 | `guards-f2.test.mjs` «AE10» |
| AE11 | A push with several refspecs | One of them is refused | The whole push is refused | `guards-f2.test.mjs` «AE11» |
| AE12 | A push with no refspec, or `HEAD` | The guard judges it | The destination is the current branch of the repository the push acts on, and a `src:dst` refspec is judged by `dst` | `guards-f2.test.mjs` «AE12, AE13» |
| AE13 | A forcing push | The branch cannot be known: detached HEAD, or a `git switch` or `git checkout` earlier in the same command | **Refused**, asking to name the branch in the refspec | `guards-f2.test.mjs` «AE12, AE13» |

**Production (TO-WRK-6)**

| ID | Given | When | Then | Covered by |
|---|---|---|---|---|
| AE14 | The repository's company declares production command patterns | A simple command matches one: Claude Code's `Bash(…)` shape, where `*` matches any text, compared with the command's arguments joined by single spaces, the program's name without its path or `.exe` | **Asked**, naming TO-WRK-6 and every pattern that matched; under D-8, refused first so the agent explains what it changes and how to roll it back, and asked each time the agent repeats it | `production.test.mjs`; `guards-f3.test.mjs` «AE14»; `hooks/guards.test.ts` «F3»; the real-session run of F3 |
| AE15 | The same | The pattern's words appear only as data, as in `echo` or a commit message | Passes | `guards-f3.test.mjs` «AE15»; the real-session run of F3 |
| AE16 | A company's declared patterns | The validator runs on its instance | It fails when a pattern lacks its "must match" or "must not match" example, or when an example gives the wrong answer | `instance.test.mjs` «INS-06»; `repo.test.mjs` «REP-09 … REP-10» |

**The standard (ADR 0027; D-4, [ADR 0031](../../decisions/0031-outside-adopted-repositories-guard-credentials-and-the-standard-and-let-a-failure-pass.md))**

The standard's header is the line that names a file's level, prefix and owner, such as `Level: core · Prefix: TO · Owner: …`, within its first five lines.

| ID | Given | When | Then | Covered by |
|---|---|---|---|---|
| AE17 | Any folder | Edit, Write or NotebookEdit targets a file that carries the standard's header, or a new file whose content carries it | **Guided** (D-11, [ADR 0033](../../decisions/0033-guide-the-agent-once-before-it-edits-the-standard-and-let-the-person-approve-in-the-chat.md)): the first time in the conversation, in each agent loop, the edit is refused with what to do: explain each change to the person and wait for their approval in the chat, then edit through `amend-standard`. After that, edits to the standard pass. The person sees no dialog | |
| AE36 | An adopted repository | The target is under the project standard's path that its team-os block declares | **Guided**, as AE17 | |
| AE18 | The same | The target is the team-os block of `AGENTS.md`, or `.team-os/adoption.json`, the inputs the guards read | **Guided**, as AE17 | |
| AE19 | Any folder | A shell command names a file of AE17, AE18 or AE36 and is not a known reader. A known reader is `cat`, `head`, `tail`, `less`, `wc`, `diff`, `grep`, `rg`, `sed -n`, `git diff`, `git log`, `git show`, `git blame`, `git status`, `Get-Content` or `Select-String`. A path inside an interpreter's inline code (`node -e`, `python -c`) counts as named | **Guided**, as AE17 | |
| AE20 | Any folder | Every command that names such a file is a known reader | Passes | |

**Reading commands**

| ID | Given | When | Then | Covered by |
|---|---|---|---|---|
| AE21 | A guarded spelling | It appears only as data, as defined above | Passes | |
| AE22 | A guarded command | It is carried by another command, as listed above | The same answer as if it ran directly | `guards-f2.test.mjs` «AE22», four tests; the real-session run of F2 |
| AE23 | Every criterion above | The command comes through the PowerShell tool, in PowerShell's spelling: backtick escapes, `--%`, here-strings, `$env:HUSKY='0'; git commit`, `& git`, `git.exe`, `Invoke-Expression` | The same answer | `guards.test.mjs` «AE23»; `guards-f2.test.mjs` «AE23» and the PowerShell rows of «AE5» |
| AE24 | A command a guard cannot read: a parse error, a command name or a needed argument built at run time, a folder that cannot be known, or a command over 128 KiB | It holds a guarded word: `git`, a word of a production pattern, or a path of the standard | **Refused** the first time in the session, saying it could not be read, why, and how to write it so it can; **asked** when the same command comes again (D-7) | `guards.test.mjs` «AE24»; `guards-f2.test.mjs` «AE24»; `hooks/guards.test.ts` «D-7» |

**Where**

| ID | Given | When | Then | Covered by |
|---|---|---|---|---|
| AE25 | A repository that is not adopted, or no repository | Any call | Only the credential guard and the standard guard act (D-3, D-4) | |
| AE26 | A session whose folder is not adopted | A command acts on an adopted repository through `cd` or `git -C` | The guards act on that command | |
| AE27 | A session whose folder is adopted | A command acts on a repository that is not adopted, such as a test repository it creates | The guards of adopted repositories do not act on it | |

**Credentials, in every folder (D-3, [ADR 0030](../../decisions/0030-outside-adopted-repositories-guard-only-credentials-and-let-a-failure-pass.md))**

A credential file is `.env`, `.env.<anything>` except the look-alikes, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `id_rsa`, `id_dsa`, `id_ecdsa`, `id_ed25519`, `credentials.json`, `service-account*.json`, or any file under a `secrets/` folder. In an adopted repository, the company's deny patterns in `adoption.json` are added. The look-alikes are names that end in `.example`, `.sample` or `.template`, and `secrets/README.md`.

| ID | Given | When | Then | Covered by |
|---|---|---|---|---|
| AE32 | Any folder | A shell command shows a credential file: `cat`, `type`, `head`, `tail`, `less`, `more` or `Get-Content` with it as an argument | **Runs with its values hidden** (D-10): the mod hides what it returns before the model reads it. Each `NAME=value` becomes `NAME=•••• (N characters)`; a key file is hidden whole. The Read and Grep tools on a credential file are hidden the same way. The programs that show a file are `cat`, `type`, `head`, `tail`, `less`, `more`, `bat`, `nl`, `tac`, `strings`, `xxd`, `od`, `hexdump`, `base64`, `sort`, `cut`, `awk`, `sed`, `jq`, `yq`, `diff`, `cmp`, `Get-Content`, `grep`, `rg`, `ag`, `Select-String`, and git's `show`, `diff`, `log` and `blame` | |
| AE33 | Any folder | `git add` names a credential file, or `git add -f` forces one | **Refused**, naming TO-SEC-1 | |
| AE34 | Any folder | A look-alike, a credential file named only as data (a `grep` pattern, a commit message), `source .env`, or `--env-file .env` | Passes | |
| AE35 | A folder that is not adopted | The credential guard or the standard guard fails | The call passes. Inside an adopted repository, AE28 refuses | |

**When something fails**

| ID | Given | When | Then | Covered by |
|---|---|---|---|---|
| AE28 | A guard that fails, or does not answer within Claude Code's hook time limit | Any call it guards in an adopted repository | **Refused**, naming the guard, and saying how to turn team-os off for one folder | |
| AE29 | A team-os build whose guards would not load, or a guard that would let a call through when it fails | CI runs on the core | CI fails | |
| AE30 | A person in a session | The guards are on | A status line under the prompt says `team-os: guards on` in an adopted repository, and `team-os: credentials and standard` elsewhere. When the line is missing, the guards are off, and `adopt-repo`'s guide says so (D-6) | |

**The close**

| ID | Given | When | Then | Covered by |
|---|---|---|---|---|
| AE31 | Each rule whose guard is now built | The initiative closes | Its `Enforced by` names the hook, through `amend-standard` | `phases/F5-close/VERIFICATION.md`: the validator against `main`, AMD-01 included |

## Non-functional requirements

| Requirement | Number | How it is measured |
|---|---|---|
| Speed | Under 10 ms per call on average and under 50 ms at the 99th percentile, the whole decision included: reading the command, the files and the answer | The replay corpus through the reader, timed per call; in a real session, the debug log's time for each `tool.check` |
| No false refusals | 0 refused or asked calls that the spec says pass | The maintainer replays the corpus at each phase, on his laptop, treating this repository as adopted. Each refusal or ask is read by hand. An ask on a write to the standard is correct. The force push of the history rewrite is a correct refusal: the maintainer would run it himself |
| Unreadable calls | Under 2% of the corpus's shell commands. Each one is a refusal under D-7, so this limit is friction: F1 measured 1 in 994 | The same replay |
| Input size | Up to 128 KiB read in full, the limit cc-safety-net uses (research §4) | A test with a longer command |
| Same verdict on every machine | Personal git settings, locale and time zone change no answer (TO-TST-10) | The tests run on Linux and Windows |
| Network, processes, writes | None from a guard | `claude plugin validate` lists every `$` call the mod makes; a test fails if it lists one that reaches the network, starts a process or writes a file |

The corpus holds 994 shell commands and 401 Edit and Write calls of this repository's sessions. It stays on the maintainer's laptop, because it holds paths and names that must not be public. An invented corpus goes into the tests.

## Out of scope

- Codex, OpenCode and other agents. pre-commit and CI cover them.
- `prompt` and `agent` hooks.
- Promoting any rule to `block`.
- The skills export script, and F6 of the validator.
- Enforcing the hooks through managed settings, which waits for an Enterprise plan.
- Git aliases, wrapper scripts (`make`, `npm run`, `./deploy.sh`), commands written to a file and run from it, and commands for another machine. They are accepted risk.
- With `push.default` set to `upstream` or `matching`, a bare forcing push is judged against the current branch. Accepted risk: the default is `simple`, which pushes the current branch.
- Sessions where Claude Code runs no mods: Desktop over WSL or SSH, `disableAllHooks`, and builds before 2.1.287. pre-commit and CI still cover them.
- The warnings of TO-TST-8, TO-WRK-1 and TO-WRK-5, unless the appetite allows (D-1). TO-TST-8 fires on 9 commands in 10 as written, so it needs a narrower target first.

## Open questions

1. ~~A command a guard cannot read (AE24): ask, or pass?~~ Settled: ask (D-2), refused once first so the reason reaches the agent (D-7).
2. ~~Outside adopted repositories: what acts, and does a failure refuse there too?~~ Settled: only a narrow credential guard, which lets a call pass when it fails there (D-3, ADR 0030).
3. ~~The standard guard: only in adopted repositories, or wherever a standard file is?~~ Settled: wherever a file carries the standard's header (D-4, ADR 0031).

## Changes

| Date | What changed in behavior | Phase |
|---|---|---|
| 2026-12-22 | In adopted repositories, staging everything is refused in Bash and PowerShell; a command that cannot be read and holds `git` asks, wrappers and pipes into a shell among them until F2; a guard that fails refuses there and lets the call pass elsewhere; the status line shows `team-os: guards on`. `git add *` unquoted and `git stage` are refused too, and `git commit -a --dry-run` passes | F1 |
| 2026-12-23 | In adopted repositories: a first ask is refused with the reason and what to do, and the same call again asks (D-7, D-8); commands carried by shells, PowerShell, cmd, evaluators and wrappers are read as if direct; skipping hooks asks; a force or deletion of a shared branch, a force without a lease, `--mirror` and `--prune` are refused; shared branches come from `adoption.json` | F2 |
| 2026-12-23 | In adopted repositories, a command that matches one of the company's production patterns asks under TO-WRK-6, refused once first (D-8); it reads through wrappers, carried shells, package runners and a shell running a script; the validator checks the patterns in the runbook (INS-06) and in `adoption.json` (REP-09, REP-10) | F3 |
| 2026-12-24 | In every folder: a command or a tool that shows a credential file runs with its values hidden (D-10); staging one is refused; the first edit to the standard in a conversation is refused with what to do, and the rest pass (D-11, ADR 0033); the status line reads `team-os: credentials and standard` outside adopted repositories | F4 |
| 2026-12-24 | A search through a credential file keeps the path, the line number and the name of each line, and hides only the value. Seven rules name the guard that enforces them | F5 |
