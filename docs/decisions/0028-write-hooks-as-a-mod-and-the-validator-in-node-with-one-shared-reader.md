# 0028. Write the hooks as a mod and the validator in Node, with one shared reader

- **Status:** accepted
- **Date:** 2026-12-21
- **Decider:** Daniel Rivas Pareja

## Context

team-os needs two kinds of code:
- **hooks**, which refuse an action in a Claude Code session before it happens: `git add -A`, a force push, `--no-verify`, a production command, an edit to the standard outside the amendment flow ([ADR 0020](0020-a-person-leads-incidents-and-authorizes-every-production-action.md), [ADR 0027](0027-amend-the-standard-through-one-classified-recorded-flow.md));
- **a validator**, which checks the standard, the plugin, the instance and each adopted repository.

Both read the same things: rule blocks, the declarations, the team-os block of `AGENTS.md`, the runbook's production commands.

They have to run on every laptop of an adopting company, including analysts who never write code and may have no Node, no Python and no Git Bash.

**Facts** ([research of 2026-12-21](../research/2026-12-21-hook-and-validator-runtime.md)):
- A native install of Claude Code needs no Node, and Git for Windows is optional (Claude Code `setup`).
- Anthropic's own plugins run their hooks in Python through a bash shim. The community runs them in Node or bash. Without their interpreter, several of them let the call through.
- No JSON parser is common to Windows, macOS and Linux.
- Claude Code's mods (`plugins/mods/*`, consulted 2026-12-21):
  - run JavaScript or TypeScript inside Claude Code, with no Node;
  - ship in the same plugin as skills;
  - refuse a tool call with `{ deny }`;
  - fail closed with a `.catch` handler.
- A hooks module imports only files inside its plugin and reads files through `$.fs.read`, not `node:fs`.
- Mods need Claude Code 2.1.287 or later. Anthropic can turn them off remotely, and `disableAllHooks`, `--safe-mode` and `--bare` turn them off too.

**What was not known:** whether the `.catch` handler and a matcher on the PowerShell tool behave as documented. Both get tested with the first guard.

## Decision

1. **The hooks are a mod inside the team-os plugin.**
   - Each guard registers for both shell tools, Bash and PowerShell.
   - Each guard carries a `.catch` handler that refuses the call when the guard fails.
2. **The validator is a Node script inside the plugin.**
   - CI runs it with `setup-node`.
   - pre-commit runs it with `language: node`, which installs Node when it is missing.
3. **One reader, shared by both.**
   - Plain JavaScript ES modules inside `plugins/team-os/`, with no build step.
   - Pure functions: text in, data out. The validator reads files with `node:fs` and the mod with `$.fs.read`, and both hand the text to the same functions.
4. **Three layers, because each can be off:**

   | Layer | Where it runs | What it covers |
   |---|---|---|
   | The mod | Each Claude Code session | It stops an action before it happens |
   | pre-commit | Each commit, with any agent or by hand | Identity, credentials and the validator on what changed |
   | CI | Each push | The full validator, gitleaks and the amendment record. It also reaches other agents |

## Alternatives considered

### Command hooks in Node
Why not: a native install of Claude Code has no Node. Plugins that rely on it search the PATH and nvm folders by hand.

### Command hooks in Python, through a shim like Anthropic's
Why not:
- on Windows, the Microsoft Store stub answers to `python3`;
- stdin arrives in the ANSI code page;
- the known cases fail open.

### sh plus a PowerShell twin
Why not: two implementations of every guard and two JSON parsers to keep in step.

### A compiled Go binary
Why not:
- an unsigned binary triggers SmartScreen, and its reputation restarts with each release;
- `hooks.json` has no per-OS field, so it needs a shell wrapper anyway;
- every release needs three builds.

Its size, about 2 MB per platform, was not the problem.

### `prompt` or `agent` hooks
Why not: a model decides, so the result is not deterministic. Each tool call also costs a model call.

### Two languages, one per piece
Why not: the mod and the validator read the same files. Two readers drift apart, which is the problem [AGENTS.md](../../AGENTS.md) rule 5 exists to avoid.

## Consequences

- **Good:**
  - Guards run on every laptop without installing anything.
  - A guard that breaks refuses instead of letting the call through.
  - The checker already used on every commit of this repository is written in Node, so it becomes the validator's starting point.
- **Bad:**
  - Mods are new. Their API may change, and Anthropic, an administrator or a flag can turn them off.
  - People on Claude Code older than 2.1.287 get no guards. The onboarding asks for 2.1.348 or later already ([ADR 0024](0024-build-each-company-instance-from-an-inventory-with-role-bundles-and-a-pinned-public-core.md)).
  - pre-commit needs Python 3.11 or later and network access the first time.
  - Mods do not run in Desktop WSL or SSH sessions.
- **Ties us to:** JavaScript for all team-os code. Leaving it would mean rewriting the reader and every guard.

## How we will know it was wrong

- A guard lets a call through when it fails, or misses a call made through PowerShell.
- The mods API changes in a way that breaks the guards more than once in a quarter.
- Anthropic turns mods off for long enough that the guards stop protecting anyone, and pre-commit and CI alone miss what the guards would have stopped.
