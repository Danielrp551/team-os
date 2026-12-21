# The causal chain

A root cause is proven when you can walk from the trigger to the symptom with no gap. Every link has a place in the code (file and line) and evidence that it behaves as you say.

## Build it

1. **Start from the symptom you reproduced**, never from a guess.
2. **Walk backwards one link at a time.** At each link, ask what produced the value or the state, and where. Keep going until you reach a trigger that explains everything below it.
3. **Attach evidence to each link:** a log line, a debugger value, a query result, or a small experiment that changes one variable. Reasoning about the code supports a link; it does not prove it.
4. **Look at the real data.** Open the actual row, payload or file. Do not classify it from its name or from what it should contain.

Write the chain into the pull request record like this:

```
trigger  → the order of the events in X (file.py:120), confirmed with a log at 14:02
link     → Y reads the stale value (other.py:48), the value captured in the debugger
symptom  → the screen shows the old total (view.tsx:33), reproduced by test_total_refresh
```

## Keep it honest

- **Hold at least one alternative hypothesis** until the evidence rules it out.
- **State a prediction that could fail**, for example: "if this is the cause, disabling the cache makes the symptom disappear". Then run it. A prediction that cannot fail proves nothing.
- **Separate what you verified from what you assumed.** List the assumptions, and verify the ones the fix depends on.
- **When a fix fails, the hypothesis was wrong.** Discard it and go back up the chain. Do not try a variant of the same idea.

## Useful moves

- **A regression** (it used to work): bisect the history with the reproduction as the test (`git bisect run`).
- **Uncommitted work in the tree** may be the cause. Check against a clean checkout before blaming the committed code.
- **The chain leads into code that is not ours:** check whether it is a known bug of the dependency, in its changelog, issue tracker and release notes, before working around it.
- **Performance:** measure a baseline first and name what limits the number. A fix with no before-and-after measurement is not a performance fix.
- **The cause is the environment** (network, quotas, clock): say so, handle it explicitly (retry, timeout, alert), and keep the evidence.
