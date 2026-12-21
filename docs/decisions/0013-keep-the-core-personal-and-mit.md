# 0013. Keep the core personal and MIT, and each instance owned by its company

- **Status:** accepted
- **Date:** 2026-12-20
- **Decider:** Daniel Rivas Pareja

## Context

team-os is a personal open-source project of its author. Companies will run their own instances. Some of its ideas come from a project standard the author helped write at a company.

Peru's copyright law, Decreto Legislativo 822, matters here. The source is the consolidated text on WIPO Lex, amended through Decreto Legislativo 1391, consulted 2026-12-20; later amendments may exist:

- **Art. 9.** Ideas, procedures, methods of operation and systems are not protected. Their expression is.
- **Art. 16.** For works made under employment or commission, other than software, ownership follows what the parties agreed. Without an agreement, rights are presumed transferred to the employer non-exclusively, as far as its usual activities require.
- **Art. 70.** The producer of a computer program is presumed to be whoever appears as such in the work.
- **Art. 71.** Unless agreed otherwise, the authors of a program are presumed to transfer its economic rights to the producer, exclusively and without limit.
- **Art. 2.** The producer is whoever "has the initiative, the coordination and the responsibility" for producing the work.

## Decision

- **The core is the author's own,** licensed under MIT, with `Copyright (c) 2026 Daniel Rivas Pareja`. It lives under the author's personal GitHub account, and commits use the author's personal identity.
- **Each company instance and everything in it belongs to that company:** its standard, its skills and its marketplace.
- **No signed agreement is pursued, and nothing waits on one before publishing.** The legal risk is recorded here once, and that is all.
- **The core takes only general ideas from any company's documents,** rewritten in its own words. Never their text, data or names, and examples are invented (art. 9).
- **"By Ruki" is brand attribution, not ownership.**

## Alternatives considered

### The company owns and publishes the core
Why not: the author would lose ownership, and the company would decide the license.

### A signed agreement with the company before publishing
Why not: the decider considers that bureaucracy unnecessary for this project.

### Apache-2.0
It adds an explicit patent grant, and Anthropic uses it for its official plugins. Why not: in a repository of documents and scripts the patent grant matters little, and MIT matches empresa-os.

### Separate licenses for text and code
Why not: one license for the whole repository is simpler for everyone.

## Consequences

- **Good:**
  - Ownership is clear from the repository itself.
  - Anyone, the adopting companies included, can use the core under MIT.
  - The pattern matches the company brain: the engine is personal, and each instance belongs to its company.
- **Bad:** without an agreement, the presumptions in arts. 16, 70 and 71 can be read in the company's favor where the work was done on its initiative or with its resources.
- **Ties us to:** never copying text from company documents into the core.

## How we will know it was wrong

A company disputes ownership of the core, or company text shows up in the core.
