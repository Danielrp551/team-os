# Communication during an incident

You draft, and the person sends. You never send a message to customers or third parties yourself.

## The update

Every update, internal or external, has the same shape:

```
[SEV<n>] <short name of the incident> · <time, with time zone>
What is happening: <the impact, in plain words and numbers>
What we know: <confirmed facts>
What we don't know yet: <open questions>
What we are doing: <current action, and who>
Next update: <time>
```

State the unknowns explicitly. An update that hides them gets read as a promise.

## Cadence

| Severity | First update | Then |
|---|---|---|
| SEV1 | Within minutes of declaring | Every 30 minutes, until resolved |
| SEV2 | Soon after declaring | Hourly |
| SEV3 | In the record | When something changes |

Always say when the next update comes, and keep the promise even when there is nothing new. Silence reads as "no progress".

## Who is told

The company instance's runbook names the internal channel, the people to tell at each severity, and who decides on customer communication. The person decides what customers are told and when. You prepare the draft, in plain language and without blame or internal jargon.

## The final update

It says:
- that the impact has ended, and since when;
- who was affected, and how many;
- **whether any data was lost or exposed;**
- what happens next: the repair of the damage, and the postmortem.
