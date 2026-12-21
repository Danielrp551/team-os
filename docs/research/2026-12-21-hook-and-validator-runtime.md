# Which runtime the hooks and the validator should use

**Date:** 2026-12-21.

**Method.**
- A research subagent read every source raw on 2026-12-21:
  - plugin repositories on GitHub (`hooks.json` and the scripts they call);
  - Claude Code's documentation as markdown;
  - Microsoft, Apple and Debian documentation;
  - pre-commit's source.
- It also built and ran a small Go hook to measure binary sizes.
- The maintainer's session then re-read Claude Code's mods pages raw (`plugins/mods/overview`, `create`, `events` and `reference`) to check the facts the decision rests on.
- The browser rung was not used: the facts that stayed open are about macOS, which no browser on Windows can check.

**Legend:** [F] fact from the source · [I] interpretation.

## The question

team-os needs two kinds of code:
- **hooks** that run on every laptop inside a Claude Code session, and that must refuse an action before it happens;
- **a validator** that checks the standard, the instance and each adopted repository, in CI and before a commit.

The people who use it include analysts who never write code. So the question is what runs on a laptop without installing anything, and fails closed when it breaks.

## What mature plugins do

| Plugin | Runtime | On Windows |
|---|---|---|
| Anthropic `security-guidance` | Python, launched by a bash shim (`sg-python.sh`) | [F] The shim looks for `python3`, `python`, then `py -3`, skips the Microsoft Store stub, converts paths with `cygpath` and forces `PYTHONUTF8=1`. Its README asks for Python 3.8 or later on the PATH |
| Anthropic `hookify` | Python (`python3`) | [F] No handling. Open issues report a missing `python3` on Windows and stdin decoded with the ANSI code page, after which blocking rules fail open |
| Anthropic `claude-security` | sh plus Python 3.9 or later | [F] If no Python works, the call goes through unchecked, with a warning |
| obra/superpowers | bash, inside a polyglot `run-hook.cmd` | [F] Without `bash.exe`, the wrapper exits 0 silently |
| thedotmack/claude-mem | Node | [F] It adds nvm and Homebrew paths by hand to find `node` |
| affaan-m/everything-claude-code | Node | [F] It resolves paths in Node and registers a separate `PowerShell` matcher |

[I] No command-hook pattern is free of dependencies, and the ones that come closest fail open. For a guard, failing open is the worst outcome.

## What each operating system guarantees

- **Windows 10 and 11:**
  - [F] Windows PowerShell 5.1 is installed by default, with `ConvertFrom-Json`.
  - [F] Git for Windows is optional (Claude Code `setup`). Its full install has bash, sed, awk, grep and perl, but no `jq`.
  - [F] MinGit leaves out bash.
- **macOS:**
  - [F] Apple wrote in the Catalina notes that Python, Ruby and Perl ship for compatibility, and that future versions would not include them by default.
  - [F] `plutil -extract` reads JSON from macOS 12.
  - Not verified: whether perl and a real `python3` exist on macOS 13 to 15.
- **Linux:**
  - [F] Debian marks `perl-base` as essential, but the JSON module is in another package.
  - Not verified: whether `python3` comes by default.

[I] No JSON parser is common to the three systems. Shell hooks would need one implementation per system.

## The options

| Option | For | Against |
|---|---|---|
| **Node command hooks** | [F] Claude Code's `hooks` page shows `node` plus a script path as the form that works on every platform | [F] A native install of Claude Code does not need Node (`setup`), so it is often missing |
| **Python command hooks** | [F] It is what Anthropic's plugins use, and pre-commit already needs Python 3.11 or later (pre-commit 4.7.0 `setup.cfg`) | [F] The Store stub, the code page and fail-open issues above |
| **sh plus a PowerShell twin** | [F] The `shell` field supports both, and Claude Code runs hooks in PowerShell when Git Bash is missing | [I] Two implementations and two JSON parsers to keep in step |
| **A compiled Go binary** | [F] A test hook built with `CGO_ENABLED=0 -ldflags="-s -w"` measured 1.95 MB on windows/amd64, 2.01 MB on darwin/arm64 and 1.84 MB on linux/amd64, and returned the expected `deny` | [F] An unsigned binary triggers SmartScreen, and its reputation restarts with each version (Microsoft, `smartscreen-reputation`). [F] `hooks.json` has no per-OS field, so choosing the binary needs a shell wrapper |
| **A Bun-compiled binary** | [F] Bun compiles for the three targets | [I] Tens of megabytes per platform: the v1.5.0 runtime archive weighs 68 to 82 MB. Not measured on a compiled hook |
| **`prompt` or `agent` hooks** | No runtime | [F] A model decides, so they are not deterministic. `agent` hooks are experimental (`hooks`). No cost figure was found |
| **A mod** | See below | See below |

## Mods

All from `code.claude.com/docs/en/plugins/mods/`, read raw on 2026-12-21.

- **What it is.** [F] A mod is a plugin with a hooks module: a JavaScript or TypeScript file that Claude Code loads directly. "You don't need Node.js, a bundler, or a build step" (`create`).
- **Same plugin.** [F] "A plugin can hold all of them, so a mod can ship in the same plugin as a skill and an MCP server" (`overview`).
- **Files.** [F] `hooks/hooks.json` holds `modules`, an array with one path to the hooks module. The same file can also hold settings hooks under `hooks` (`reference`, Files).
- **Module rules.** [F] The hooks module is an ES module that exports `register(on, options)`. It imports only files inside the plugin directory, by relative path, with `import` declarations at the top. The one bare import allowed is `claude-code` (`create`). [I] So a mod cannot import `node:fs`: it reads files through `$.fs.read`, which is limited to 4 MiB per file (`reference`, Limits).
- **Blocking.** [F] A `tool.call` hook refuses a call by returning `{ deny: '…' }` without calling `next`. Claude reads the text as the tool's result (`events`).
- **Matchers.** [F] A matcher filters by tool name, with a string, an array or a regular expression, as in `{ tool: ['Edit', 'Write'] }` (`events`).
- **Asking the person.** [F] `$.ui.ask` asks a question before a tool runs (`events`).
- **Failing closed.** [F] If a hook throws or times out before it calls `next`, Claude Code skips it and the call goes on. A `.catch` handler chained onto the registration can answer in its place with `{ deny: … }`. If the handler itself fails, the hook is skipped as if it had none (`events`, "Handle a hook that fails").
- **Limits.** [F] A hook's own execution time is 40 seconds on v2.1.339 or later, and 10 seconds before. A `.catch` handler has 15 seconds on v2.1.339 or later, and 1 second before (`reference`, Limits).
- **Where it runs.** [F] On by default from v2.1.287 in the terminal. It runs in the CLI, the Desktop Code tab, VS Code, `claude -p`, Remote Control and cloud sessions, but not in Desktop WSL or SSH sessions (`overview`).
- **What turns it off.** [F] `disableAllHooks` and an organization's `allowManagedModsOnly` stop a mod and leave the rest of its plugin loaded (`overview`). [F] Anthropic can serve the rollout switch off remotely, and `--safe-mode` and `--bare` also turn mods off (`overview`, `troubleshoot`).
- **Managed hooks first.** [F] Hooks in managed settings run before any mod's `tool.call` hook (`events`).

[I] A mod is the only option that runs the same way on every laptop without installing anything, and it can fail closed. Its risks are that it is new, and that someone else (Anthropic, an administrator, a flag) can turn it off. Neither risk is worse than a command hook that fails open when its interpreter is missing.

## pre-commit

- [F] `language: node` installs Node through nodeenv with prebuilt binaries, which needs network access (pre-commit `node.py`).
- [F] pre-commit itself needs Python 3.11 or later (4.7.0).

[I] pre-commit is the layer for people who commit. It does not reach analysts who never commit, and it does not need to.

## Traps

1. **A guard that fails open.** A command hook that errors or times out lets the call through unless it sets `onFailure: "block"` (v2.1.295 or later, `hooks`). A mod needs its `.catch` handler.
2. **Only Bash is filtered.** [F] The `if` filter of a command hook sees the Bash tool only. The PowerShell tool needs its own matcher (`hooks`). [I] A guard on `git add -A` that names only Bash is bypassed through PowerShell.
3. **`.cmd` files in exec form.** [F] On Windows, exec form needs a real `.exe` (`hooks`).
4. **POSIX paths.** [F] `/c/Users/…` paths break native Python and Node started from Git Bash (closed issue #2043 of `claude-plugins-official`, mitigated with `cygpath`).
5. **The code page.** [F] Windows decodes stdin with the ANSI code page unless told otherwise. Spanish accents trigger it.
6. **PowerShell drops quotes.** [F] A `command` made only of quoted strings is printed instead of run (`hooks`).

## What could not be verified

- Whether perl, a real `python3` and `jq` exist on macOS 13 to 15.
- Whether `python3` comes by default on Ubuntu and Debian.
- How SmartScreen treats a binary that arrives through git or the plugin cache.
- The size of a Bun-compiled hook.
- Whether the `.catch` handler fails closed in practice, and whether a matcher on `PowerShell` catches that tool. Both are documented, and both get tested when the first guard is built.
- The cost of `prompt` and `agent` hooks.
