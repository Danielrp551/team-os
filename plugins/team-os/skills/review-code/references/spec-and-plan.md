# Mode D: reviewing a spec or a plan

A spec or a plan is reviewed before any code exists, by a reader with fresh context. The point is to find what a builder would still have to guess.

## What the reader receives

The document itself, the documents it depends on, and the rules of the standard that apply. For a plan, those documents are the spec and the design; for a spec, the research. It does not receive the session's history.

## What it checks

**For a spec:**
- What a builder would still need to know before starting.
- Which acceptance criterion could be read two ways by two people.
- Which edge cases a user would expect but the spec does not mention.
- Which requirement has no number, or no way to be measured.
- What is implementation detail rather than visible behavior, and belongs in the design instead.
- Whether more than three questions remain open.

**For a plan:**
- Which step has no test, or a test that does not name a criterion.
- Which criterion of the phase no step covers.
- What the plan adds that the spec did not ask for.
- Whether the phase is vertical, verifiable on its own, and reviewable in one sitting.
- Whether `VERIFICATION.md` was written before implementation, and says what result counts.
- Whether the plan is several times longer than its part of the spec. If it is, it is transcribing the program.

## What it returns

A list of questions and gaps. Each one says where it is in the document and why it matters.
- The author answers whatever the code or the documents can answer.
- Only the questions that only the person can answer go to the person.
