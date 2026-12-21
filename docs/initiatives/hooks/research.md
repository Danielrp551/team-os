# Research: the hooks

**Date:** 2026-12-21. **Level:** 2.

**Method.**
- The maintainer's session read the mods guide bundled with Claude Code 2.1.353 (`plugin-authoring`: its reference and the API's type declarations, about 32,000 lines) and the mods pages of code.claude.com/docs.
- A first research subagent tried the API on Claude Code 2.1.354 in Windows, with throwaway mods loaded through `claude -p --plugin-dir` and 11 runs on a small model. It also ran two older builds (2.1.280 and 2.1.100) in an empty configuration.
- A second research subagent read the primary sources raw: Claude Code's permissions and hooks pages, git's documentation, Microsoft's PowerShell documentation, the npm registry, and the source, documentation and issues of the two most adopted command guards. It ran the git spellings in throwaway repositories with git 2.45.1.
- The maintainer's session re-checked three facts in the saved files: the debug lines of guards that refused when they failed, the type comment on who answers a hook's ask, and the permissions page's "isn't a security boundary".

**Legend:** [F] fact from the source · [E] experiment · [I] interpretation.

## 1. A guard that fails, and the two shells

- [E] A `tool.call` or `tool.check` hook that throws, or hangs, is skipped and the command runs. With a `.catch` handler on its registration, the command is refused and the model reads the reason. Seen in ten debug lines such as `hook failed closed: tb: errorKind=Error ... (tool.call; its .catch answered)`.
- [E] A hung hook is cut at 40 s, and its `.catch` has 15 s more. [F] The docs give 40 s and 15 s from v2.1.339, and 10 s and 1 s before it.
- [E] Once, a `.catch` in the same module also answered a sibling hook that had none. The mechanism is not known.
- [E] `{ tool: 'Bash' }` does not hear the PowerShell tool. `{ tool: ['Bash', 'PowerShell'] }` hears both, and `e.command` holds the raw text in both.
- [F] On Windows without Git Bash, Claude Code does not register the Bash tool at all (hooks page, consulted 2026-12-21).
- [F] `claude plugin validate` lists every `gating hook without .catch`, but exits 0. [E] Confirmed.

**Verdict: adopt.**
- Every guard gets its own `.catch` that refuses.
- Every shell guard names both tools.
- The CI fails on the line `gating hook without .catch`.

## 2. Refuse or ask

- [E] `tool.call` returning `{ deny }` reaches the model as the tool's error, with no prompt.
- [E] `tool.check` returning `{ decision: 'deny', reason }` reaches it as "Permission to use Bash denied by plugin …: reason".
- [F] A hook's ask "is a person's … No classifier's allow settles it, its block still refuses … Where nobody can be asked it is a deny" (type declarations of 2.1.353, `ToolCheckResult.plugin`).
- [E] Under `claude -p`, a hook's ask was refused in both the default and the auto permission modes.
- [F] Claude Code's own documentation says a permission rule "isn't a security boundary": `git -C . push` escapes `Bash(git push *)`, and `bash -c '…'` escapes `Bash(rm *)` (permissions page). The type declarations call a command matcher in a hook "a convenience, not a security barrier: a respelled command gets past it".

**Verdict: adopt.**
- `ask` for what the person may authorize: production commands, editing the standard, and skipping hooks when the person asked.
- `deny` for what nobody authorizes in a session: staging everything, and force-pushing a shared branch.
- The guards catch a cooperating agent's mistake. They are not a barrier against someone set on getting past them, and the spec says so.

## 3. Which folder, and reading files

- [E] `$.session.cwd()` follows `cd` between commands, shared by Bash and PowerShell. `$.session.root()` stays at the launch folder.
- [E] The hook runs before the command, so in `cd sub && git add -A` it still sees the old folder. Only reading the command reveals the `cd`.
- [E] `$.fs.read` read the session's `AGENTS.md`, another plugin's files and a file outside both, with no prompt, in 1 to 4 ms. The limit is 4 MiB a file.
- [E] The Bash tool reports POSIX paths and `$.session.cwd()` Windows paths, so a comparison normalizes them.
- [E] A trivial guard costs 1 to 12 ms per call.

**Verdict: adopt.** A guard decides by the folder the command acts on: the session's current folder, then each `cd`, `Set-Location`, `git -C` and `--git-dir` in the command. It reads that folder's `AGENTS.md` for the team-os block.

## 4. Telling a flag from text

- [F] A hook gets only the raw command text, for both shells. Claude Code's own rule matcher splits on `&&`, `||`, `;`, `|`, `|&`, `&` and newlines, looks inside `$(…)` and subshells, and parses PowerShell's syntax tree, but it gives none of that to a hook (permissions and hooks pages).
- [F] The two most adopted guards both moved from regular expressions to a real parser because of false positives:
  - destructive_command_guard: 6,455 stars on 2026-12-21; issues #544, #619, #750 and #751 are false positives on heredocs, backticks and quoting.
  - cc-safety-net: 2,272 stars, MIT; issues #352, #353, #403, #423, #434 and #456 are false positives of the same kinds. Its `docs/residual-risk.md` treats a false positive on a common safe command as "merge-blocking".
- [F] Neither covers our workflow rules out of the box: staging everything, `commit -a`, skipping hooks, or asking before production commands.
- [F] destructive_command_guard's licence is "MIT License (with OpenAI/Anthropic Rider)": it grants no rights to Anthropic or to anyone acting for it. [I] Its code and rules are not copied here.
- [F] Parsers that could be vendored:
  - `unbash` 6.0.6: ISC, no dependencies, ESM, about 322 KB, a full Bash syntax tree with heredocs and substitutions. Published 2026-12-06, one maintainer.
  - `shell-quote`: does not split on newlines and has no heredocs.
  - `bash-parser`: stale, with 20 dependencies.
  - `tree-sitter-bash`: native, 20 MB.
  - No JavaScript parser for PowerShell was found on npm.
- [F] PowerShell's rules a tokenizer must honor (Microsoft's `about_Quoting_Rules`, `about_Parsing`, `about_Pipeline_Chain_Operators`, consulted 2026-12-21):
  - single quotes are literal;
  - the backtick escapes;
  - `@' '@` here-strings;
  - `&&` and `||` exist only from PowerShell 7;
  - `--%` turns the rest of the line into one raw string.
- [E] With `--%`, Windows PowerShell 5.1's own parser returns `git commit --% -n -m "x"` with `-n -m x` as one argument.
- [E] Running PowerShell's real parser costs 320 to 470 ms per call.
- [I] Nobody ran `unbash` or `shell-quote` on test commands. Auto mode's classifier refused that probe in the subagent, and it was not retried. Their behavior is read from source, not seen.

**Verdict: adapt.**
- Parse each command into simple commands and their arguments.
- Treat as text:
  - quoted strings;
  - the values of `-m` and `-F`;
  - comments;
  - heredoc bodies, unless a shell reads them.
- Look inside `bash -c`, `powershell -Command`, `$(…)` and wrappers.
- When a command holds a guarded word but cannot be read, ask; elsewhere, let it pass.
- Whether to vendor `unbash` or write a smaller parser of our own is a design decision.

## 5. Git spellings

[E] Run with git 2.45.1 in throwaway repositories. [F] Option texts are from git's documentation (git-scm.com and the `Documentation/*.adoc` sources, consulted 2026-12-21).

| Spelling | Effect | What the guard should do |
|---|---|---|
| `git add -A`, `--all`, `--no-ignore-removal`, `.`, `./`, `:/`, `:(top)`, `..`, `*`, combined flags such as `-fA`, abbreviations such as `--al` | Stages everything, or everything under the folder | Refuse (TO-GIT-2) |
| `git add -u`, `-n`, `-p`, `git add path/`, `git add -- -A` | Tracked files only, a dry run, hunks, or named paths | Allow |
| `git commit -a`, `--all`, `-am`, `-qa` | Stages tracked changes, then commits | Refuse (TO-GIT-2) |
| `git commit --no-verify`, `-n`, `-nm`, `--no-verif` | Skips pre-commit and commit-msg | Ask: TO-GIT-5 allows it when the person asks |
| `git push --no-verify`, and `merge`, `pull`, `rebase`, `am` with `--no-verify`; `git am -n` | Skips their hooks | Ask |
| `git -c core.hooksPath=…` in any spelling, `GIT_CONFIG_COUNT`/`KEY`/`VALUE`, `git config core.hooksPath` | Disables every hook | Ask |
| `HUSKY=0`, `LEFTHOOK=0`; `SKIP=` | Turn off husky, lefthook, or named pre-commit hooks; git's own hooks still run | Ask |
| `git push -n`, `git merge -n`, `git pull -n`, `git rebase -n`, `git commit --no-post-rewrite` | A dry run, `--no-stat`, or the post-rewrite hook only | Allow: look-alikes |
| `git push -f`, `--force`, `+main`, `+HEAD:main`, `-fu`, flags after the refspec, `--mirror` | Overwrites the remote | Refuse on a shared branch. Elsewhere, refuse without a lease (TO-GIT-4) |
| `--force-with-lease` together with `--force`, in any order | A plain force | As above: the lease does not protect |
| `--force-with-lease`, `--force-with-lease=<ref>:<sha>`, with or without `--force-if-includes` | A protected rewrite. Only the form with an expected value is not experimental | Allow on a branch that is not shared |
| `git push --delete`, `-d`, `origin :branch` | Deletes remote refs | Refuse on a shared branch |
| `git -C <dir>`, `--git-dir`, `--work-tree`, `cd <dir> &&` | Changes the repository and the branch | Strip the option, then decide in that folder |

[F] Git accepts any unambiguous prefix of a long option. [E] `--no-verif` and `--al` worked; `--forc` failed as ambiguous.

**Verdict: adopt** the table as the guards' test set, the "allow" rows as much as the "refuse" rows.

## 6. Production commands

- [F] Claude Code's permission rules use `Bash(gcloud run services update-traffic *)`: `*` matches any text, including spaces, and the same shape works for `PowerShell(…)` (permissions page).
- [F] Codex's rules match a prefix of the arguments, apply the most restrictive decision, and carry `match` and `not_match` examples that are checked when the rules load (developers.openai.com/codex/rules, consulted 2026-12-21).
- [F] cc-safety-net's rule files carry `tests` with commands that must be blocked and commands that must pass.

**Verdict: adapt.**
- The runbook declares production commands in Claude Code's own `Bash(…)` shape, which people writing a runbook may already know.
- The guard matches each simple command's arguments, not the raw text.
- Each pattern carries one command that must match and one that must not. The validator checks them, so a `*` that is too wide is caught before it ships.

## 7. Testing a guard without a session

- [E] `claude plugin test <folder>` ran a guard's `*.test.ts` in 0.3 to 0.6 s, with no model call, no login and an empty configuration. It exits 1 when a test fails.
- [E] A test of a `tool.call` guard needs a stub beneath it for the allowed path; a `tool.check` test needs none.
- [E] On 2.1.280, `claude plugin test` exits 1 because modules are off in that build.
- [I] The CI installs a pinned Claude Code of at least 2.1.339. That it works on a Linux runner is not verified yet.

**Verdict: adopt.** It runs alongside `node --test` over the pure reader, which holds the parser and the rules.

## 8. When the mod does not load

- [E] A module with a syntax error prints one line on stderr under `claude -p` and the command runs unguarded: `broken: hooks module did not load: … does not parse`.
- [E] On 2.1.280, modules are off for installed plugins, with one stderr line. On 2.1.100, nothing is printed: the guards are simply absent.
- [F] Mods need Claude Code 2.1.287 or later (mods documentation, consulted 2026-12-21).

**Verdict: adapt.**
- The CI proves the module loads.
- A person can see that the guards are on.
- How they see it is a design decision.

## What this changes in the frame

- **Criterion 3,** "a guard that breaks refuses", is shown with `claude -p` and the debug log, as above. What stays for a person is the interactive ask: what the dialog shows, and that auto mode does not answer it.
- **Criterion 2,** no false refusals, now has a known enemy: quoting, heredocs and text that looks like a flag. The replay corpus goes through the parser, not through patterns.
- **TO-TST-8's warning** fires on nine commands in ten as written (§1 of `STATUS.md`). Unless the spec narrows it, it stays out of this appetite.
- **New risk:** a mod that does not load guards nothing, and on old builds says nothing.

## Not verified

- A person's interactive ask, in the default and auto modes.
- `unbash` and `shell-quote` on real commands, and PowerShell 7.
- `claude plugin test` on a Linux runner.
- The working folder of a subagent.
- Git aliases (`git -c alias.x='add -A' x`).
- Whether a `.catch` answering a sibling hook is intended behavior.
