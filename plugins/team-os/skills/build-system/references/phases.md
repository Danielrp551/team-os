# Phases

## How to cut them

- **Vertical, not by layer.** Each phase goes through every layer it needs and ends in a result someone can see or measure. "First the schema, then the API, then the screen" is three phases that each prove nothing.
- **Verifiable on its own.** If a phase can only be checked after the next one ships, merge the two or cut them differently.
- **Reviewable in one sitting.** If it is too large to review, split it.
- **For a new system, start with a skeleton.** The first phase is a thin path that runs end to end in the real environment and does almost nothing. Every later phase widens a road that already works.

## Before any code: PLAN and VERIFICATION

For each phase, write both documents before you implement it.

- **`PLAN.md`:**
  - scope: what is in, what is out, and what it also fixes;
  - the assumptions you checked;
  - the design for this phase;
  - the changes, file by file;
  - the tests, each naming the criterion it covers;
  - the risks.
- **`VERIFICATION.md`:** how each criterion of this phase will be checked, in which environment, and what result counts. Write it before you see any results, so the bar cannot move afterwards.

Then review the plan with `review-code` in mode D: a read-only reader with fresh context. Record its findings, and what you changed because of them, in the last section of `PLAN.md`.

## During the phase

- **Execution is continuous** once the plan is approved. Record every judgment call in the log of `STATUS.md`, with a line saying what you decided and why.
- **Stop only for:**
  - something irreversible;
  - something security-sensitive;
  - an effect outside the worktree (a merge, a push, production);
  - a plan that turns out to be wrong.
- **A broken plan is not patched in place.** Stop, say what broke, and update `PLAN.md`, or present a decision.

## Delivering a phase

1. Fill the evidence column of `VERIFICATION.md`, one row per criterion.
2. Review the diff against the spec with `review-code` in mode A.
3. Open a pull request that links the criteria and the phase documents. A person merges it.
4. Deploy only with the person's explicit authorization. Verify what is actually serving, not the exit code of the deploy.
5. Write `DONE.md`: where it runs, since when, how to roll back, what changed in behavior, and what remains.
6. Update §0 and the phases table of `STATUS.md`, and `spec.md` if behavior changed, in the same change.

Once `DONE.md` exists, a phase's `PLAN.md`, `VERIFICATION.md` and `DONE.md` are history. They are not edited afterwards.
