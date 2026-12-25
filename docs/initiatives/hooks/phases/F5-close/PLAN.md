# F5 · the close · Plan

## Scope

- **In:**
  - **The amendments of AE31,** through `amend-standard`. Each rule whose guard is now in the mod names it in **Enforced by**: TO-GIT-2, TO-GIT-4, TO-GIT-5, TO-WRK-6 and TO-SEC-1. The declarations that said "still to build" about these guards, TO-DCL-6 and TO-DCL-7, now say what reads them. All of them are editorial: what each rule demands does not change. Under D-11 the maintainer approves them in the chat first.
  - **`adopt-repo`'s guide to the guards:** what each one does, the status line, what the person sees, what to do when one is wrong, and a short note for the team in the adoption's pull request.
  - **`amend-standard`'s "What enforces this flow",** which still described an ask dialog and a CI check "to build". Both exist now, the guard as D-11 made it.
  - **The interactive check left from F4:** the plugin's own run on credential files, in real sessions.
- **Out:**
  - The warnings of F6 (D-1).
  - Promoting any rule to `block`, which is its own amendment.
- **Visible result:** in a real session, a credential file declared by the company shows its names and lengths through Read, `cat`, `Get-Content` and `Select-String`, and never a value. The five rules name their hooks.

## How the interactive check runs

The laptop's own secret hook, from another plugin, refuses to create a test `.env` or key file, and that is respected (F4). The check uses a file the company declares instead: `config/app-keys.yml`, named in the deny rules of the throwaway repository's `adoption.json`, with invented values. It runs through the same code as a `.env`; the names of the built-in credential files are covered by the tests.

## The amendments, as drafted for the maintainer

| Rule | Enforced by, before | Enforced by, after |
|---|---|---|
| TO-GIT-2 | to build: a Claude Code `PreToolUse` hook filtered with `"Bash(git add *)"` and `"Bash(git commit *)"`… | hook: the staging guard of the team-os plugin, before each Bash and PowerShell call in an adopted repository |
| TO-GIT-4 | to build: a Claude Code `PreToolUse` hook filtered with `"Bash(git push *)"`… | hook: the shared-branch guard of the team-os plugin, before each Bash and PowerShell call in an adopted repository, with the branches of `.team-os/adoption.json` |
| TO-GIT-5 | to build: a Claude Code `PreToolUse` hook that blocks `--no-verify`. The CI template re-runs the pre-commit checks | hook: the hook-skipping guard of the team-os plugin, before each Bash and PowerShell call in an adopted repository. The CI template re-runs the pre-commit checks |
| TO-WRK-6 | to build: the production-command hook driven by the company's incident runbook (ADR 0020) | hook: the production guard of the team-os plugin, which asks before each command that matches the runbook's patterns, copied to `.team-os/adoption.json` (ADR 0020) |
| TO-SEC-1 | guard: gitleaks in `pre-commit` and in the CI template | guard: gitleaks in `pre-commit` and in the CI template; hook: the credential guard of the team-os plugin, in every folder, which hides the values of credential files from what the agent reads and refuses `git add` of one |
| TO-DCL-6 | … The production-command hook, still to build, will read its command patterns | … The production guard of the team-os plugin reads its command patterns |
| TO-DCL-7 | … The guards that read it are still to build | … The credential guard of the team-os plugin reads the credential patterns; the guards that read the rest are still to build |

Each one adds to **History**: "Edited 2026-12-24 (editorial: its hook exists)."
