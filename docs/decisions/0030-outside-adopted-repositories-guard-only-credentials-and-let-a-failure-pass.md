# 0030. Outside adopted repositories, guard only credentials, and let a failure pass

- **Status:** superseded by [0031](0031-outside-adopted-repositories-guard-credentials-and-the-standard-and-let-a-failure-pass.md)
- **Date:** 2026-12-21
- **Decider:** the maintainer
- **Supersedes:** none. It narrows [ADR 0028](0028-write-hooks-as-a-mod-and-the-validator-in-node-with-one-shared-reader.md), which says every guard refuses the call when it fails, for folders that are not adopted.

## Context

- The team-os plugin is installed for the whole user, so its guards run in every folder of a person's machine ([ADR 0012](0012-distribute-through-a-company-marketplace.md)).
- ADR 0012 and [ADR 0026](0026-adopt-repositories-by-rescuing-first-at-two-levels-and-in-fleets.md) say the hooks act only in adopted repositories, "except the secrets hook, which is useful everywhere".
- ADR 0028 says each guard carries a `.catch` handler that refuses the call when the guard fails.
- **Known on 2026-12-21:**
  - Outside an adopted repository there are no `deny` rules such as `Read(./.env)` and no gitleaks in pre-commit, because `adopt-repo` writes them.
  - A guard that fails, with a `.catch` that refuses, refuses every call it hears (the hooks initiative's [research](../initiatives/hooks/research.md) §1). In a folder that is not adopted, that is every shell command of the person, in every project, until the plugin is turned off.
  - A credential hook that matches words in the command text refused 2 of 994 commands in this repository's sessions, and both were false positives ([STATUS of the hooks initiative](../initiatives/hooks/STATUS.md) §1).

## Decision

Outside adopted repositories, only a narrow credential guard acts. It refuses a shell command that shows or stages a credential file, reading the command's arguments rather than its text, and it lets look-alikes such as `.env.example` pass. When it fails there, the call passes. Inside adopted repositories, every guard still refuses when it fails.

## Alternatives considered

### No guard outside adopted repositories
Why not: it breaks what ADR 0012 and ADR 0026 promise, and leaves the only real gap open: folders with no `deny` rules and no gitleaks.

### The same credential guard, refusing when it fails everywhere
Why not: one bug would stop every shell command on the person's machine, in projects that never adopted team-os. Outside an adopted repository a failure loses an extra protection; inside, it loses the standard's guarantee. The two costs are not alike.

## Consequences

- **Good:** a person's credentials get a guard in every folder, and a broken guard never stops work outside the company's repositories.
- **Bad:** outside adopted repositories, a bug in the credential guard goes unnoticed until someone looks at the debug log, and the guard is absent meanwhile.
- **Ties us to:** two failure policies in one mod, chosen by whether the repository is adopted. Leaving it costs a change to the mod and a new decision record.

## How we will know it was wrong

- A credential reaches a commit or a conversation outside an adopted repository while the guard had failed.
- Or the credential guard refuses safe commands often enough that people turn the plugin off.
