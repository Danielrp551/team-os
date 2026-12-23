# F3 · production commands · Plan

## Scope

- **In:**
  - **The production guard** (TO-WRK-6, ADR 0020; AE14, AE15). A command that matches one of the company's production patterns asks, naming TO-WRK-6 and every pattern that matched. Under D-8, the first time in the session it is refused with the reason, so the agent explains what the command changes and how to roll it back. When the agent repeats it, the person decides.
  - **The pattern format.** Claude Code's `Bash(…)` shape, where `*` matches any text, and the older `:*` suffix as a prefix match. Each pattern carries one command that must match and one that must not.
  - **The contract:**
    - the runbook's «Commands that touch production» lists the patterns in that format;
    - the validator checks each pattern's examples on the instance (INS-06, AE16);
    - `adopt-repo` copies the patterns into `company.production` of `.team-os/adoption.json`;
    - the validator checks them there too (REP-09), and warns when the field is missing (REP-10).
  - **The quick reject knows the production programs.** The mod keeps, for the session's folder, the program names of its repository's patterns. It reads them again only when `adoption.json` changes, by its modification time. Without that, a production command with no `git` in it would pass the quick reject unread.
- **Out:**
  - The credential and standard guards, and the status line outside adopted repositories: F4.
  - Matching a production pattern across commands joined by the shell, such as `kubectl config use-context prod && kubectl apply`. Each simple command is matched on its own, as Claude Code's own permission rules do.
- **Visible result:** in a throwaway adopted repository whose `adoption.json` declares `Bash(acmectl deploy * --env prod*)`:
  - a real session refuses `acmectl deploy api --env prod` once with TO-WRK-6, then asks;
  - `acmectl deploy api --env staging` and `echo "acmectl deploy api --env prod"` pass.

## Assumptions checked

| Assumption | How it was checked | Holds |
|---|---|---|
| Claude Code's rules use `Bash(…)` with `*` matching any text, and an older `:*` suffix | code.claude.com/docs permissions page, research §6 (consulted 2026-12-21) | From the docs |
| `$.fs.stat` returns `mtimeMs` | Type declarations of 2.1.355 | From the docs; the adapter's tests answer it |
| The quick reject is the only place that needs the patterns before reading files | `judgeShell` reads files only after `concerns()` | Yes |

## Design for this phase

**Patterns** (`lib/production.mjs`, pure).
- **`parseItem(line)`** reads one runbook list item. It returns `{ pattern, matches, notMatches }`, or `{ error }` naming what is missing.

  ```
  - `Bash(acmectl deploy * --env prod*)` · matches `acmectl deploy api --env prod` · not `acmectl deploy api --env staging`
  ```

- **`compile(pattern)`** accepts `Bash(…)` or `PowerShell(…)`. Both are applied to both shells, because the program is the same.
  - Inside the parentheses, `*` matches any text, and the rest matches itself.
  - A trailing `:*` means "this, then anything or nothing".
  - The program's name is compared without its path, `.exe`, or case.
- **`matchesRun(compiled, argv, dynamic)`** joins the arguments with single spaces and returns `"yes"`, `"no"` or `"maybe"`.
  - "maybe" means a word built at run time could make it match. Such a word stands for a sentinel that only a `*` can match.
- **`checkExamples(item)`** reads each example as a Bash command line. It fails when the "matches" example does not match, or the "not" example does.

**The guard** (`judgeProduction` in `lib/guards.mjs`).
- For each simple command in an adopted repository, the patterns come from that repository's `adoption.json`.
- "yes" asks TO-WRK-6, naming every pattern that matched.
- "maybe" is unreadable (AE24), under TO-WRK-6: «a word of this command is built when it runs, and it may touch production».
- A program name built at run time is unreadable when the text holds a production program's name. That is the same rule as for `git`.
- **The reason:** «TO-WRK-6: this command touches production, as the company's runbook declares (`<pattern>`). A person authorizes every production action. Tell the person what it changes and how to roll it back.»

**The quick reject.**
- `concerns(text, programs)` also lets through any text that holds a production program's name as a word.
- A pattern whose program has a `*` puts `*` in the list, and then nothing is rejected quickly.
- `judgeShell(text, shell, start, io, carried, programs = [])` takes the list. The mod caches it by folder and by `adoption.json`'s `mtimeMs`; the tests and the replay pass it.

**The contract.**
- `company.production` in `adoption.json` is a list of `{ "pattern", "matches", "notMatches" }`.
- REP-09 errs when an entry has the wrong shape, or its examples answer wrong.
- REP-10 warns when the field is missing, and names each field that is.
- INS-06 reads the runbook's «Commands that touch production»:
  - a finding for each item that does not parse or whose examples answer wrong;
  - another when the section lists no pattern.

  It names TO-DCL-6, so it warns while that rule is in `warn`.
- The runbook template shows the format, and the instance fixture uses it.

## Changes by file

| File | Change |
|---|---|
| `plugins/team-os/lib/production.mjs` | New: parse, compile, match, check the examples |
| `plugins/team-os/lib/where.mjs` | One reader of `adoption.json` per repository, for shared branches and production |
| `plugins/team-os/lib/guards.mjs` | `judgeProduction`; the quick reject with programs |
| `plugins/team-os/hooks/register.ts` | The cached program list |
| `plugins/team-os/scripts/checks/instance.mjs`, `scripts/checks/repo.mjs`, `scripts/validate.mjs` | INS-06; REP-09 and REP-10 for `company.production` |
| `plugins/team-os/templates/instance/incident-runbook.md`, `skills/adopt-repo/…` | The format; copying the patterns |
| `tests/hooks/production.test.mjs`, `tests/hooks/guards-f3.test.mjs`, `plugins/team-os/hooks/guards.test.ts`, `tests/validator/*` | Written before the code |
| `plugins/team-os/.claude-plugin/plugin.json` | 0.0.37 |

## Tests

Written before the code, each seen to fail first.

| Test | Covers |
|---|---|
| `production.test.mjs`: items that parse and that do not; `*` inside and at the end; `:*`; a path and `.exe`; case; examples right and wrong | AE14, AE16 |
| `guards-f3.test.mjs`: a match asks TO-WRK-6 naming every pattern; through a wrapper and `bash -c`; in PowerShell; as data passes; a staging pattern; a variable that may match is unreadable, one that cannot passes; no `adoption.json`, or a repository that is not adopted, passes; the quick reject lets a production program through | AE14, AE15, AE23, AE24, AE25 |
| `guards.test.ts`: a production command with no `git` is refused once, then asked, through the mod's cached list; an edited `adoption.json` is read again | AE14, D-8 |
| `instance.test.mjs` INS-06 and `repo.test.mjs` REP-09 and REP-10 | AE16, the contract |

## Risks

| Risk | Mitigation |
|---|---|
| A pattern that is too wide asks on every command | Its "not" example is checked on the instance and in each repository |
| A company declares no patterns | INS-06 warns, and the guard passes everything, as before |
| The cached program list goes stale | It is keyed by folder and by `adoption.json`'s modification time |

## Independent review of this plan (2026-12-23, read-only)

A fresh reader, who also read Claude Code's permissions page, found 11 gaps. Each changed the design as follows; where the design above says otherwise, this section wins.

| Finding | What changed |
|---|---|
| A trailing ` *` also matches the command alone in Claude Code, and `:*` keeps a word boundary | Both match the command alone or followed by more words, never a longer word |
| The quick reject knew only the session folder's patterns, so `cd api && acmectl deploy …` from a workspace root went unread | A command that changes folder is always read in full, and each place is judged by its own repository's patterns |
| Unreadable cases watched only `git` | Every gate also watches the production programs: carried shells, pipes into a shell, `eval`, wrappers with unknown options, `Start-Process`, parse errors and nesting. A folder that cannot be known uses the session repository's patterns. What `xargs` adds counts as unknown. Production has its own unreadable text |
| A run-time word against a literal (`--env $E` against `--env prod*`) answered "no" | Each run-time word is tried with every word of the pattern; one under a `*` matches any value |
| A malformed `adoption.json` could make the mod refuse every command | The loader never throws; a bad file or entry guards no production, and REP-09 reports it |
| `AWS_PROFILE=prod aws …`: the reader moves assignments into the environment | Assignments before the program in a pattern match the command's environment |
| `npx`, `pnpm dlx` and `exec`, `bunx`; `bash ./deploy.sh prod`; quoted literals copied from permission rules | Package runners and a shell running a script are judged by what they run; quotes in a pattern are removed |
| A pattern that starts with `*` matches its words written as data; a "not" example of another program proves nothing | INS-06 and REP-09 report both. The template says to name the program and to declare each flag order and each switch to production |
| Cache: a missing file, the root lookup, a subagent's folder | A missing file is looked for again on every call; the root is kept per folder. A subagent's folder is still not verified |
| Contract: a missing or translated heading, PowerShell examples, the fixture and `adopt-repo` | INS-06 reports a runbook without the section or with no pattern; PowerShell examples are read as PowerShell; the fixture and `adopt-repo` are updated |
| Tests: the bare command, `:*`'s boundary, a cd from a folder that is not adopted, an unknown folder, `xargs`, pipes, an unknown option, `--env $E`, a malformed file, `git push heroku main` | Each is a test, written before its fix |
