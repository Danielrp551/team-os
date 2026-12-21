# Writing the spec

`spec.md` is the contract of behavior: what the system does, as seen from outside. It is a living document and stays true for as long as the system exists.

## What goes in, and what does not

The test is this: if the implementation could change without changing what anyone observes, the detail does not belong in the spec. It goes in `design.md`.

- **In:** the problem; who it is for; the success criterion; acceptance criteria; non-functional requirements with numbers; what is out of scope.
- **Out:** class names, tables, libraries, the order of the internal steps.

## Acceptance criteria

- Give each criterion an ID that is never reused, such as `AE1` or `AE2`.
- Write it so it can be checked: "Given <context>, when <action>, then <observable result>".
- One behavior per criterion. If it has an "and", it is probably two criteria.
- Fill "Covered by" as tests are written, with the name of the test or the evidence that proves the criterion.
- Write a few criteria, and well. A spec nobody can review in one sitting gets approved without being read.

## Non-functional requirements

Give each one a number and a way to measure it. For example: "p95 under 800 ms for the list endpoint, measured in production logs over 24 hours". Without a number it is a wish, not a requirement.

Cover the ones that apply: performance, security, cost, availability, data retention, and accessibility.

## Open questions

- Mark each one where it applies, and list them under "Open questions".
- No more than three may remain open before design starts. If more remain, keep specifying.

## The fresh reader

When the spec seems complete, review it with `review-code` in mode D, which gives it to a reader that has not seen this session. Ask it what a builder would still need to know, and where two people could read a criterion two different ways.
- Answer what the code or the documents can answer.
- Bring to the person only the questions that only the person can answer.

## Keeping it alive

- When a phase changes visible behavior, update the spec in the same change that closes the phase, and add a line under "Changes".
- At the close of the initiative, compare what runs with the spec. Update the spec to match reality, and turn any gap into a follow-up. Never rewrite the intent from the code without saying so.
