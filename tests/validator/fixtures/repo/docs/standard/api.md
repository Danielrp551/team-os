# API

Level: project · Prefix: SHOP · Owner: the Acme shop lead
Scope: the shop's API. Invented for the validator's tests.

The key words MUST, MUST NOT, SHOULD, SHOULD NOT and MAY in this document are to be interpreted as described in BCP 14 (RFC 2119, RFC 8174) when, and only when, they appear in all capitals.

### SHOP-API-1 · Every handler validates its input

- **Rule:** Every handler MUST validate its input before using it.
- **Why:** A handler trusted its input and stored a negative price (invented example, 2026-12-02).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** `src/`
- **Debt:** 2 on 2026-12-01, frozen in `.team-os/debt/SHOP-API-1.txt`
- **Exceptions:**
  - `src/legacy.py`: the shared legacy client, Acme shop ADR 3, until 2027-06-30
- **History:** Added 2026-12-21 (Acme shop ADR 1).
