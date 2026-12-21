# Declarations

Level: core · Prefix: TO · Owner: the Acme maintainer
Scope: what each company declares.

The key words MUST, MUST NOT, SHOULD, SHOULD NOT and MAY in this document are to be interpreted as described in BCP 14 (RFC 2119, RFC 8174) when, and only when, they appear in all capitals.

### TO-DCL-1 · The standard

- **Rule:** Each company MUST declare its prefix, and no two levels MAY share one.
- **Why:** Two levels with one prefix make an id ambiguous (invented example, 2026-12-03).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** to build: the validator checks the prefixes
- **Applies to:** every company
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (ADR 0003).
