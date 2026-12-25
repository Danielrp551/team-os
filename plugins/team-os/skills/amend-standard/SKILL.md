---
name: amend-standard
description: Change a rule of the engineering standard, at any level, through one recorded flow. The change is classified first, because the class decides the evidence, who approves and what is written. Covers new rules, editorial fixes, tightening, loosening, changes of meaning, promotion to block, re-freezing debt, exceptions, variants, retirement and redaction. Use whenever someone wants to add, change, relax, remove or exempt a rule, or promote one to block.
when_to_use: >-
  Trigger phrases: "cambia esta regla", "agrega una regla al estándar", "quita esa regla", "esa regla me estorba",
  "promueve la regla a block", "necesito una excepción", "afloja esta regla", "enmienda el estándar",
  "change this rule", "add a rule to the standard", "remove this rule", "promote to block", "I need an exception".
license: MIT
---

# Amend the standard

> Paths that start with `${CLAUDE_PLUGIN_ROOT}` are in this skill's plugin. If that name reached you as it is, it means the folder two levels above the one that holds this file.

Every change to a rule goes through this flow, whatever its level: the core, a company or a project. The standard only stays a standard if no change reaches it unrecorded ([ADR 0006](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0006-protect-a-company-standard-with-an-amendment-flow.md)).

Four rules hold throughout:

1. **Classify before you write.** The class decides the evidence, the approver and the record. When it is unclear whether a change tightens or loosens, treat it as loosening.
2. **What binds needs the owner.** Promoting to `block`, loosening, changing a meaning, retiring, re-freezing debt, exceptions, looser variants and redactions all need the owner of that level's standard. Anyone may add a rule in `warn`, tighten one in `warn`, or make an editorial fix ([ADR 0014](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0014-one-owner-approves-what-binds.md)).
3. **The approval is recorded verbatim,** with who gave it and when. An account may be shared, so the record names the approver as declared.
4. **An id never changes meaning.** A change of meaning retires the id and adds a new rule.

The format of every field and record is in `${CLAUDE_PLUGIN_ROOT}/standard/rule-format.md`. This skill is how to change them.

Talk to the person in their language. The standard's text stays in English at the core level, and follows the language the company declares at the other levels.

## The classes

The full table, with what each class records, is in [`references/classes.md`](references/classes.md). In short:

| Class | Approves |
|---|---|
| Editorial: clearer wording, same meaning | Anyone. The reviewer confirms the meaning did not change |
| New rule, in `warn` | Anyone |
| Tighten | Anyone while the rule is in `warn`. On a `block` rule, the new part returns to `warn` until its guard covers it |
| Loosen | The owner |
| Change of meaning | The owner: the id is retired, and a new rule is added |
| Promote to `block` | The owner, with a date and the guard in the same change |
| Re-freeze debt | The owner, because it loosens |
| Exception | The owner |
| Variant at a lower level | Free if stricter. The owner if looser |
| Retire | The owner |
| Redact data that must not be public ([ADR 0025](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0025-redact-accepted-records-that-hold-data-that-must-not-be-public.md)) | The owner |

## Steps

**1. Understand the request.**
- Find the rule: its id, level and area, in `index.json` once the validator generates it, or in the area files.
- Record the request verbatim, with who asked and when.
- If no rule exists yet, this is a new rule.

**2. Classify** with [`references/classes.md`](references/classes.md).

**3. Gather the evidence, and research with judgment.**
- **Measure how often the rule is violated today,** with the query or command that produced the figure (TO-WRK-4).
- **A new rule** carries a dated incident, measurement or source.
- **A loosening** says why the rule was wrong, or what it costs.
- Apply the research criterion of `${CLAUDE_PLUGIN_ROOT}/standard/working-method.md`.

**4. Draft the change** in the rule format, with its history line, following [`references/records.md`](references/records.md).
- **A promotion** brings its guard, seen to fail with a mutation (TO-TST-2) and failing on an empty scan (TO-TST-3), plus the frozen debt file.
- **An exception** brings its marker in the code and its entry under the rule.

**5. Check the impact.**
- Which repositories, rules and skills the change touches.
- Whether it changes a declaration (DCL).
- Whether a lower level's variant now conflicts with the rule.

**⏸ Checkpoint.** The approver the class requires says yes. Present the change on its own, as `${CLAUDE_PLUGIN_ROOT}/skills/build-system/references/decisions.md` describes:
- the rule today;
- the change;
- the evidence;
- the impact;
- the recommendation.

Record the approval verbatim. A class that anyone may approve still needs the person who asked to confirm the final text.

**6. Apply it on a branch.**
- Run the checks: the team-os validator once it exists, and the standard's own checks in CI.
- Ask before you push and before you open the pull request.

**7. Deliver it at its level,** following [`references/delivery.md`](references/delivery.md):
- **the core:** a release;
- **a company:** an instance plugin version;
- **a project:** a pull request in its repository.

If a declaration changed, run `adopt-repo` again on the repositories it touches.

**8. Tell the people it affects,** with a short note: what changed, why, from when, and what they must do.

## Proposing upward

- **A project** that needs a company rule changed proposes a company amendment.
- **A company** that needs a core rule changed proposes it to the public core, as an issue or a pull request. Ask before posting, because it is an outward action. The proposal carries no data about the company: rewrite its evidence in general terms first.

## What enforces this flow

- **The standard guard of the team-os plugin.** The first time an agent edits a standard file in a conversation, at any level, the edit is refused with an instruction: explain each change to the person, with its final text, and wait for their approval in the chat. Later edits in that conversation pass, with no dialog ([ADR 0033](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0033-guide-the-agent-once-before-it-edits-the-standard-and-let-the-person-approve-in-the-chat.md)). The approval that counts is the person's, in the chat.
- **The validator's amendment checks,** in pre-commit and CI. A rule whose text changed needs a new dated history line (AMD-01). A rule is never removed, only retired, and a retired id is never used again (AMD-02, AMD-03). The classes that need the owner name the approver (AMD-04). A new rule records when it was added (AMD-05). A promotion, a loosening or a re-frozen debt needs its own approved history line (AMD-06). On GitHub Free a red check does not block a merge, but nobody misses it.

## Known traps

| Trap | What to do |
|---|---|
| "Remove that rule, it gets in my way" | It is a retirement or a loosening: it goes to the owner, and the hook asks |
| A loosening dressed as an editorial fix | The reviewer compares the meaning. When in doubt, it is a loosening |
| Promoting without a guard, or with one that passes on an empty scan | TO-TST-2 and TO-TST-3 before the promotion |
| Re-freezing debt silently, like `betterer -u` or ArchUnit's refreeze | It loosens: the owner approves |
| Changing a rule's meaning but keeping its id | Retire the id and add a new rule, as Rust makes a substantial change a new RFC |
| An exception with no end | `until=` with a date, or `never` with its reason |
| A proposal to the core that carries company data | Rewrite the evidence in general terms before posting |
| Two levels that silently contradict each other | The lower level declares `Varies:`, with its reason |
| The rule and its guard in separate changes | A verifiable rule brings its guard in the same change |

## What this produces

- The changed rule, with its history line and the approval as declared.
- A guard and a frozen debt file, for a promotion.
- A marker in the code and an entry under the rule, for an exception.
- A pull request at the right level, and a note to the people affected.

## Completion criteria

- The change is classified, and approved by whom its class requires.
- The evidence is dated, and today's violations are measured.
- The history line is written, with the old text for a loosening.
- The change is delivered at its level, and the people affected were told.

## Sources

The ideas come from these sources. No text was copied from any of them:
- Cloudflare's engineering standards (2026-08-04): an owner per domain, and explicit promotion from flagging to enforced.
- The Rust RFC process: a substantial change is a new RFC, with a note in the original.
- OWASP ASVS: ids that keep their meaning across versions and forks.
- The first adopting company's project standard (2026-10-27): amendments marked inline with the old text, exceptions marked in code and in a table, and a new verifiable rule that brings its guard.
- Claude Code's hooks documentation (consulted 2026-12-21): a `PreToolUse` hook that answers `"ask"` shows the person a prompt with its reason, and counts as a refusal when no one can answer.
