# The classes of change

The formats named here are defined in `${CLAUDE_PLUGIN_ROOT}/standard/rule-format.md`.

| Class | What changes | Evidence | Approves | What is written |
|---|---|---|---|---|
| **Editorial** | Wording or clarity, not meaning | None | Anyone. The reviewer confirms the meaning is the same | History: "Edited YYYY-MM-DD (editorial)." |
| **New rule** | A rule that did not exist, always starting in `warn` | A dated incident, measurement or source in **Why** | Anyone | The full rule block. History: "Added YYYY-MM-DD (<decision>)." |
| **Tighten** | The rule asks for more | Dated, in **Why** | Anyone while the rule is in `warn`. On a `block` rule, the new part goes back to `warn` until its guard covers it | History: "Tightened YYYY-MM-DD (<decision>): <what now also holds>." |
| **Loosen** | The rule asks for less | Why it was wrong, or what it costs | The owner | History: "Amended YYYY-MM-DD by <decision>, approved by <who>. Previously: "<old text>"." |
| **Change of meaning** | It becomes a different rule | As for a new rule | The owner | The old block becomes a tombstone that names the new id. The new rule is added |
| **Promote to `block`** | **State** goes from `warn` to `block` | The guard, seen to fail with a mutation and failing on an empty scan. Today's violations, frozen in the debt file | The owner, with a date | **State:** `block (since YYYY-MM-DD)`. **Enforced by** names the guard. **Debt** names the file and the count. History: "Promoted YYYY-MM-DD, approved by <who>." |
| **Re-freeze debt** | New violations are accepted into the debt file | Why they are accepted | The owner, because it loosens | **Debt** shows the new count and date. History: "Re-frozen YYYY-MM-DD, approved by <who>: <why>." |
| **Exception** | One place is exempt | Its reason, the decision, and an end date or `never` | The owner | The marker in the code, and the entry under **Exceptions** |
| **Variant** | A lower level changes a higher rule | Its reason | Free if stricter. The owner if looser | A rule at the lower level, with its own id and **Varies:** naming the higher id |
| **Retire** | The rule stops applying | Why | The owner | A tombstone: "Retired YYYY-MM-DD (<decision>), approved by <who>. <why>. Replaced by <id>, if any." |
| **Redact** | Data that must not be public is removed, and the meaning stays | What must not be public | The owner | A note at the end of the record ([ADR 0025](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0025-redact-accepted-records-that-hold-data-that-must-not-be-public.md)) |

## When the class is not obvious

- **Tighten or loosen?** If any case that passed before would now fail, it tightens. If any case that failed before would now pass, it loosens. If both happen, it is a change of meaning.
- **Editorial or not?** Read the old and the new text against the same three cases: one that passes, one that fails, and one at the edge. If any result differs, it is not editorial.
- **A request to "remove" a rule** is a retirement, unless the person wants it to stop applying only in one place, which is an exception.
