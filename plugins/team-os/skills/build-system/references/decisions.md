# Presenting and recording decisions

## Who decides what

- **The person decides** anything that changes how the product behaves, what it costs, who it affects, or that would be expensive to reverse.
- **You decide** technical choices that change none of that, and you report them. Record them as resolved by engineering.

## How to present a decision

Present one decision per message, so it is never buried among others. Each one has five parts:

1. **What it is**, in one sentence.
2. **How it works today**, with facts you verified and their source.
3. **Who it affects**: users, other systems, other teams, cost.
4. **What each option does.** Usually there are two or three, labelled A, B and C. For each, say what changes, what it costs, and what it ties us to.
5. **Your recommendation and why**, keeping facts and opinion apart.

Do not compress several decisions into one question. A compressed question gets sent back asking for context, and it costs more than writing the context the first time.

## How to record it

Record each decision in the decisions table of `STATUS.md` (§4):

| ID | Date | Decision | Approved by | State |
|---|---|---|---|---|
| D-3 | 2026-12-21 | **B.** Retry with an idempotency key. A was discarded: duplicate charges on timeout | The person's words, verbatim | settled |

- IDs are never reused.
- A decision that changes later gets a new ID that names the one it replaces, and the old one is marked as replaced.
- When the person picks something that was none of the options, record what they chose and say that it was none of the options.

## When it also needs a decision record

Write a decision record in the repository's decisions folder when:
- reversing the decision would be expensive, such as a platform, a data model, a contract or a provider; or
- someone is likely to ask again in a few months.

Use the same format as the company's other decision records, with the discarded alternatives. Keep them few: most decisions belong in the table.

## Settled means settled

Do not ask a settled decision again. If new evidence contradicts it, stop and present that evidence as a new decision.
