# {{Area name}}

Level: {{company / project}} · Prefix: {{PREFIX}} · Owner: {{person or role}}
Scope: {{what this area covers}}

The key words MUST, MUST NOT, SHOULD, SHOULD NOT and MAY in this document are to be interpreted as described in BCP 14 (RFC 2119, RFC 8174) when, and only when, they appear in all capitals.

<!-- Format: plugins/team-os/standard/rule-format.md in the team-os core. One block per rule. -->

### {{PREFIX}}-{{AREA}}-1 · {{the rule as a short sentence}}

- **Rule:** {{the requirement, with MUST / SHOULD}}
- **Why:** {{the reason, with dated evidence}}
- **Strength:** {{MUST / SHOULD}} · **State:** {{warn / block}} (since {{YYYY-MM-DD}})
- **Enforced by:** {{guard <name> / hook <name> / to build: <what> / review}}
- **Applies to:** {{paths, globs or kinds of change, or "all"}}
- **Debt:** {{none / <count> on YYYY-MM-DD, frozen in .team-os/debt/<ID>.txt}}
- **Exceptions:** {{none / list}}
- **Varies:** {{the higher-level ID, and why, only when this rule varies one}}
- **History:** Added {{YYYY-MM-DD}} ({{decision}}).
