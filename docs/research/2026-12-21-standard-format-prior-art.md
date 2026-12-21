# How engineering standards format, enforce and evolve their rules

**Date:** 2026-12-21.

**Method.** A research subagent read the sources, raw where possible, all consulted on 2026-12-21. The browser rung opened a page but failed to read it before the extension disconnected. The sources it was meant for are marked secondary.

**Legend:** [F] fact from the source · [I] interpretation.

## Sources

- **Cloudflare, "How Cloudflare enforces engineering standards using AI"** (2026-08-04; raw, read in full)
  - [F] Its standards are RFCs with MUST and SHOULD under RFC 2119, with front matter stating the domain and the status. An owner per domain gives the final approval.
  - [F] An agent extracts each claim into JSON, with a slug that "remains unchanged" when the RFC is updated.
  - [F] An approved RFC produces non-blocking findings. Only after explicit promotion to "enforced" does a violated MUST hold back approval or block the merge.
  - [F] More than 60 RFCs. About 230,000 violations flagged and nearly 16,000 approvals held back.
  - [F] Mechanically checkable rules go to linters.
  - [F] The article does not describe how exceptions, violation counts or amendments work.
- **RFC 2119 and RFC 8174** (raw)
  - [F] MUST is an absolute requirement. SHOULD allows valid reasons to deviate, whose implications must be weighed.
  - [F] Per RFC 8174, the words carry that meaning only in capitals, and a boilerplate sentence declares it.
- **OWASP ASVS 5.0** (May 2025; raw)
  - [F] Ids follow chapter.section.requirement, and are cited with the version, because "the identifiers may change between versions". Even unchanged requirements got new ids in 5.0.
  - [F] Three levels.
  - [F] Patch releases only loosen requirements.
  - [F] Forks must keep traceability.
- **ArchUnit user guide** (raw)
  - [F] `FreezingArchRule` stores existing violations in a versioned plain-text store. Later runs report only new ones, and fixing a violation shrinks the store.
  - [F] By default a rule fails when its scan matches nothing.
- **ESLint bulk suppressions** (raw documentation; announced April 2025, secondary)
  - [F] Suppressions live in a committed file.
  - [F] ESLint fails when a suppression is no longer needed, until it is pruned.
- **Betterer** (raw). [F] Results are committed. The check fails when a result gets worse, and updates the baseline when it improves.
- **Semgrep `--baseline-commit`** (raw). [F] It reports only findings that are not in the baseline commit.
- **SonarQube's "new code" policy** (summary). [F] After a set period, new code becomes part of the overall code.
- **Ruff** (raw issue). [F] It has no official baseline.
- **Google Python Style Guide** (raw)
  - [F] Each rule has a definition, pros, cons and a decision.
  - [F] Suppressions carry an explanation, so they can be searched.
- **Rust RFC process** (raw)
  - [F] Once accepted, only very minor changes are amendments.
  - [F] A substantial change is a new RFC, with a note in the original.
- **Claude Code memory documentation** (raw)
  - [F] `CLAUDE.md` is context, not enforced configuration.
  - [F] `.claude/rules/` reads only the `paths` field.
  - [F] Contradictory instructions are resolved arbitrarily.
- **Practitioner posts** (single authors; raw through APIs)
  - [F] Rule ids with an "Enforced by" line.
  - [F] Tombstones for retired ids.
  - [F] Two-sided ratchets.
  - [F] Debt with due dates.
- ***Building Evolutionary Architectures*, 2nd edition** (secondary). [F] It defines a fitness function as an objective integrity assessment of architectural characteristics. The exact text was not reached.

## Ideas taken

[I] Each of these traces to the sources above:
- **Immutable ids with tombstones** (Cloudflare, ASVS, practitioners).
- **Capitalized keywords** (RFC 8174).
- **Two axes, strength and state, with explicit promotion** (Cloudflare).
- **A machine index** (Cloudflare).
- **A typed "Enforced by" line** (practitioners).
- **Guards that fail when their scan is empty** (ArchUnit).
- **Two-sided ratchets in committed files,** frozen at promotion (ESLint, Betterer, ArchUnit).
- **Exceptions with reasons, marked in the code** (Google, practitioners).
- **Variants that keep traceability** (ASVS).
- **Amendments by class,** with a new id for a change of meaning (Rust, ASVS).

## Traps

- **Rules nobody enforces.** `CLAUDE.md` is context, not enforcement.
- **Ids that change,** as ASVS 5.0 shows.
- **Baselines silently re-frozen,** such as Betterer's `-u` or ArchUnit's refreeze.
- **Guards that pass on an empty set.**
- **Standards too large to load into context** (Cloudflare).

## Not verified

- How Cloudflare handles exceptions, counts and amendments: its article does not say.
- The text of the 2nd edition of *Building Evolutionary Architectures*.
- Spotify's Soundcheck, whose site returned 503.
- Pylint's baseline.
