# 0032. Read shell commands with our own reader of the guards' subset

- **Status:** accepted
- **Date:** 2026-12-21
- **Decider:** the maintainer's session, as an engineering choice reported to the maintainer (D-5 of the hooks initiative)
- **Supersedes:** none

## Context

- The hooks need to know what a shell command runs. A word inside a quoted string, a commit message or a heredoc is data; the same word as an argument of `git add` is a flag ([research](../initiatives/hooks/research.md) §4).
- Claude Code gives a hook only the raw text of a Bash or PowerShell command, with no parsed form (code.claude.com/docs, permissions and hooks pages, consulted 2026-12-21).
- **Known on 2026-12-21:**
  - The two most adopted command guards moved from patterns to a parser because of false positives on quoting, heredocs and backticks. Their issue trackers show that is where false positives live.
  - `unbash` 6.0.6 is a complete Bash parser in JavaScript: ISC, no dependencies, about 322 KB, one maintainer, published ten months before.
  - No JavaScript parser for PowerShell was found on npm.
  - TO-SEC-10 makes adding a dependency a reviewed decision. A vendored parser would run before every shell command of every person.
- **Not known:** how `unbash` behaves on real commands. Auto mode's classifier refused the probe that would have run it, and it was not retried.

## Decision

The guards read commands with a reader of our own (`plugins/team-os/lib/shell.mjs`), written for the subset of Bash and PowerShell the guards need. Anything outside that subset makes the command unreadable, and an unreadable command that holds a guarded word asks the person (D-2).

## Alternatives considered

### Patterns over the raw text, with quoted strings blanked
Why not: the false positives the research measured. A word inside a string still matches, and `bash -c "…"` or a heredoc escapes it.

### Vendor `unbash`, and write only the PowerShell part
Why not: third-party code that runs before every command, from one maintainer, with behavior nobody here had seen. It reads far more of Bash than the guards need, and still leaves PowerShell to us.

## Consequences

- **Good:**
  - No dependency.
  - A reader small enough to review in one sitting.
  - Every gap is visible as "unreadable" instead of a silent pass.
  - On the 994 shell commands of this repository's sessions, it found unreadable only the 2 that bash itself cannot parse (`bash -n`). The guards asked about 1 of them and refused none.
- **Bad:** we own the subset. Each spelling it does not read yet is our work, found through the replay and through reports.
- **Ties us to:** the reader's contract of steps (`run`, `cd`, `scope`). Moving to a full parser later means writing an adapter to that contract, and the guards stay as they are.

## How we will know it was wrong

- The replay or the people who use team-os keep finding commands it reads wrong, faster than they can be fixed.
- Or unreadable commands go over 2% of a real corpus, so the asks become noise.
