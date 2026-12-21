# The evidence ladder

Climb as high as the change allows, and say in the pull request record which level you reached. When you cannot reach level 1, write down what is missing to make the behavior testable, so the gap is visible.

| Level | What it is | Typical use |
|---|---|---|
| **1. Automatic test** | A test that fails without the fix and passes with it, run where the project allows | Logic, data transformations, rules |
| **2. Reproducible check** | A script or query anyone can re-run, whose output shows the behavior before and after | Data in a real environment; projects that do not run their test suite locally |
| **3. Documented manual check** | Exact steps, the environment, the time, and a screenshot or recording of the result | Screens, third-party flows, things no script can reach |

Below level 3 there is no evidence, only a claim.

## Red-green, for level 1

1. Write the test and run it. It must fail, and fail **because of the cause**, not because of its own setup.
2. Apply the fix and run it. It passes.
3. Remove the fix and run it again. It fails again. This step proves that the test guards the fix.
4. Restore the fix and run it. It passes.

Prefer extending the test that already owns that behavior over adding a new one.

## What counts as evidence

| Claim | Evidence | Not evidence |
|---|---|---|
| The bug is fixed | The original reproduction, re-run, now passes | "The code changed" |
| Tests pass | The command and its output, read | "All tests pass" with no output |
| It works in production | What is actually serving, plus a real measurement | The exit code of the deploy |
| The screen is right | A browser screenshot of the real page | A component rendering in isolation |
| A subagent finished its part | The diff, checked against what was asked | The subagent's own report |

Never paste credentials or personal data into evidence. Redact them.
