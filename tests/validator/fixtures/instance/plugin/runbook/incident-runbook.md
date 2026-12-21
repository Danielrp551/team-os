# Incident runbook: Acme

Invented for the validator's tests.

## Where incidents live

- Records: docs/incidents/YYYY-MM-DD-<slug>.md
- Channel: an invented incident channel
- Who can lead: the Acme engineering lead
- How to escalate when the lead is unreachable: call the second lead

## Severity thresholds

| Severity | Threshold |
|---|---|
| SEV1 | any message sent to customers by mistake |
| SEV2 | a feature down for more than an hour |
| SEV3 | anything else that needs a fix |

## Commands that touch production

- `acmectl deploy --env prod`
