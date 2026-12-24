# F4 · the guards that act in every folder · Plan

## Scope

- **In:**
  - **The credential guard** (TO-SEC-1; AE32 to AE35; D-3 and ADR 0031). It acts in every folder. Outside adopted repositories, a failure lets the call pass.
  - **The standard guard** (ADR 0027; AE17 to AE20 and AE36; D-4 and ADR 0031). It acts in every folder, before an Edit, Write, MultiEdit or NotebookEdit, and before a shell command that would change a standard file.
  - **The status line outside adopted repositories** (AE30): `team-os: credentials and standard`. The mod passes `credentials and standard`.
- **Out:**
  - The Read tool. In adopted repositories, the deny rules of `.claude/settings.json` already cover it (TO-SEC-2), and the spec guards shell commands only.
  - A credential named through a variable, such as `cat $F`. Asking about every variable path would be noise.
  - The warnings of F6.
- **Visible result:**
  - In a folder that is not a repository, a real session refuses `cat .env` and lets `cat .env.example` and `grep -n API_KEY .env.example` pass.
  - In the core repository, an Edit to `plugins/team-os/standard/git.md` is refused once, naming `amend-standard`, then asked.

## Design for this phase

**Credentials** (`lib/secrets.mjs`, pure).
- **`isCredential(path, globs)`** looks at the path's name and folders:
  - `.env`, `.env.<anything>` and `<anything>.env`;
  - `*.pem`, `*.key`, `*.p12`, `*.pfx`;
  - `id_rsa`, `id_dsa`, `id_ecdsa`, `id_ed25519`;
  - `credentials.json`, `service-account*.json`;
  - any file under a `secrets/` folder;
  - in an adopted repository, the company's `Read(./…)` deny patterns from `adoption.json`.

  The look-alikes pass: names that end in `.example`, `.sample` or `.template`, and `secrets/README.md`. `<anything>.env` matches the core's own deny default `Read(./**/*.env)`, which the spec's list left out.
- **What shows a file:**
  - `cat`, `type`, `head`, `tail`, `less`, `more`, `bat`, `nl`, `tac`, `strings`, `xxd`, `od`, `hexdump`, `base64`;
  - `sort`, `cut`, `awk`, `sed`, `jq`, `yq`;
  - `Get-Content` and its alias `gc`;
  - `grep`, `egrep`, `fgrep`, `rg`, `ag` and `Select-String`, whose first word is the pattern unless `-e`, `-f` or `-Pattern` gives it.

  This widens the spec's list of seven. `grep API_KEY .env` prints the line that holds the key.
- **What stages a file:** `git add` or `git stage` naming a credential, with or without `-f`.
- **What does not show it:**
  - `source .env` and `--env-file .env` hand it to a program, not to the conversation;
  - a credential named as data, such as a `grep` pattern or a commit message;
  - `cp`, `mv` and `ls`.

**The standard** (`lib/standard.mjs`, pure).
- **`hasHeader(text)`:** one of the first five lines, outside a fence, is the standard's header. This is the validator's own pattern (`lib/rules.mjs`).
- **A guarded target is:**
  - a file whose current text has the header;
  - a Write whose new content has it, or an Edit whose `new_string` adds it;
  - in an adopted repository:
    - a file under the project standard's path, as the team-os block declares it;
    - `.team-os/adoption.json`;
    - `AGENTS.md` when the change touches the team-os block. For an Edit, that is when `old_string` lies inside the block or either string holds a marker. For a Write, it is when the new content's block differs from the current one.
- **Through the shell** (AE19 and AE20):
  - **the candidates:** each written word that names an existing file and ends in `.md` or `.json`, or is `AGENTS.md`, or lies under the project standard's path; each target of an output redirection (`>`, `>>`, PowerShell's `>` and `Out-File`/`Set-Content`/`Add-Content`); and each quoted path of that kind inside `node -e`, `python -c`, `ruby -e`, `perl -e` or `pwsh -c` code;
  - **a guarded candidate asks unless the command only reads it.** The readers are:
    - the spec's readers: `cat`, `head`, `tail`, `less`, `wc`, `diff`, `grep`, `rg`, `sed` without `-i`, `Get-Content`, `Select-String`, and `git` `diff`, `log`, `show`, `blame` and `status`;
    - and, added here, `ls`, `stat`, `file`, `bat`, `more`, `awk` without `-i`, `jq` and `yq` without `-i`, `cp` with the file as a source, and `git add`, `git commit` and `git ls-files`.

    Staging an edit that was already asked about would only ask a second time, and `amend-standard` ends with exactly that commit.
  - A redirection into a guarded file always asks.
- **The answer:** asked, under the rule `ADR-0027`. The reason:

  > «team-os: `<file>` is part of the standard, which changes through the amend-standard skill: it classifies the change, records who asked and why, and has the person confirm the final text (ADR 0027). Approving this edit here leaves no record.»

  Under D-8, the first time it is refused.

**The mod.**
- A second `tool.check` hook, on Edit, Write, MultiEdit and NotebookEdit. Its own `.catch` judges adoption from the target file's folder, not the session's.
- The shell hook's quick reject also lets through any text that holds a credential name, `.md`, `.json` or `AGENTS`.
- The status line shows in every folder: `guards on` in an adopted repository, and `credentials and standard` elsewhere.
- **Failure:**
  - outside adopted repositories, a guard that fails lets the call pass (ADR 0031);
  - inside, it refuses, as before.

**The reader.** It records the target of each output redirection in a run's `writes`, in both shells.

## Changes by file

| File | Change |
|---|---|
| `plugins/team-os/lib/secrets.mjs`, `lib/standard.mjs` | New |
| `plugins/team-os/lib/shell.mjs` | `writes` |
| `plugins/team-os/lib/guards.mjs` | `judgeCredentials`, `judgeStandardShell`, `judgeEdit`; the quick reject |
| `plugins/team-os/hooks/register.ts` | The edit hook and its failure handler; the status line in every folder |
| `tests/hooks/secrets.test.mjs`, `standard.test.mjs`, `guards-f4.test.mjs`, `plugins/team-os/hooks/guards.test.ts` | Written before the code |
| `plugins/team-os/.claude-plugin/plugin.json` | 0.0.39 |

## Tests

Written before the code, each seen to fail first.

| Test | Covers |
|---|---|
| `secrets.test.mjs`: each credential name and each look-alike; deny globs | AE32 to AE34 |
| `guards-f4.test.mjs`, credentials: each program that shows, in Bash and PowerShell, in a folder that is not a repository and in an adopted one; `git add .env`, `git add -f .env`; data, `source`, `--env-file`, `cp`; a deny pattern of the company | AE32 to AE35, AE23 |
| `standard.test.mjs`: the header in the first five lines, in a fence, on line six | AE17 |
| `guards-f4.test.mjs`, the standard: an Edit and a Write of a file with the header, in a folder that is not a repository; a new file whose content has it; the project standard's path, `adoption.json`, and `AGENTS.md`'s block in an adopted repository, against an edit to the rest of `AGENTS.md`; through the shell, `sed -i`, a redirection, `node -e` writing it, `mv`, against the readers | AE17 to AE20, AE36 |
| `guards.test.ts`: the edit hook refuses once, then asks; a failure outside an adopted repository lets the edit pass, and inside refuses; the status line `credentials and standard` | AE28, AE30, AE35, D-8 |

## Risks

| Risk | Mitigation |
|---|---|
| Every amendment shows a dialog (ADR 0031's own "bad") | That is the decision. The refusal tells the agent to use `amend-standard`, which asks the person anyway |
| `.md` in a command makes the guard read files | Only existing files named by a written word are read, at most once each per call; the replay measures the cost |
| The credential list misses a company's own secret file | Its deny patterns are added in adopted repositories; elsewhere the list is the core's |

## Independent review of this plan (2026-12-23, read-only)

A fresh reader found 16 gaps. The engineering ones changed the design as follows; where the design above says otherwise, this section and the two decisions below win.

| Finding | What changed |
|---|---|
| The company's deny patterns would refuse `.env.example` and `secrets/README.md` | Look-alikes win over every rule and pattern |
| A program's operand read as a path: `jq -r .key resp.json`, `rg -g '*.key'` | The first operand of `jq`, `yq`, `sed` and `awk` is code, and the values of `grep` and `rg` options are not files |
| Names too wide: `example.env`, `credentials.example.json`, `src/secrets/index.ts`, a certificate under `.venv` | `example`, `sample`, `template` and `dist` anywhere in the name make a look-alike; source and documents under `secrets/` are code; vendored folders are left out |
| Everyday uses that print nothing were refused: `grep -q`, `sed -i`, `cut -f1`, `export $(cat .env \| xargs)` | They pass, and the reader marks what a substitution captures |
| The Read tool printed what `cat` could not | **D-10**: shown credentials run with their values hidden, through the shell, Read and Grep |
| A file error on a candidate would refuse in an adopted repository | Errors while looking at a candidate make it "not known to be the standard" |
| The quick reject missed the company's own patterns | The mod passes the literal pieces of its deny patterns |
| Redirections with no command, after a group or a loop, and `< file` were lost | The reader records what each redirection writes or reads, with or without a command |
| Readers that are not in the spec's list would ask | The list grows: `test`, `find` without `-delete` or `-exec`, `git grep`, `sha256sum`, `sort`, `nl`, `echo`, `markdownlint` without `--fix`, PowerShell's `Test-Path`, `Get-Item`, `gc` and `sls` |
| An edit was judged by its strings | It is applied in memory, a BOM and CRLF included, and the header and the block are compared before and after |
| Every amendment would ask again for each edit; templates and fixtures carry headers | **D-11**, ADR 0033: one instruction to the agent per conversation and no dialog; a header that still holds `{{placeholders}}`, and a file under `fixtures/`, are not the standard |
| `MultiEdit` is not a Claude Code tool; NotebookEdit sends `notebook_path` and `new_source` | The hook guards Edit, Write and NotebookEdit |
| More ways to print a credential: `~/.aws/credentials`, `.netrc`, `.git-credentials`, `.npmrc`, `cat .env*`, `git show HEAD:.env`, `git diff .env`, `diff`, comma lists in PowerShell, `"$HOME/.ssh/id_rsa"` | All are hidden |
| Cost: `.md` in the quick reject | A reader is recognised before any file is read; only `.md` files are read for the header, and `adoption.json` by name |
| The edit hook's failure handling | Outside an adopted repository a failure lets the edit pass; inside it refuses, judged from the edited file's folder |
| Test gaps | Each case above is a test, written before its fix |

**Accepted and recorded:** `python -c` and `node -e` reading a credential, `printenv`, `docker compose config`, a credential copied to another name and then shown, and `Get-Content .env | ForEach-Object …` in PowerShell, which is hidden as a show.
