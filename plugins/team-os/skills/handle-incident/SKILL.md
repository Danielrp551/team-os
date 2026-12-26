---
name: handle-incident
description: Respond to a production incident as a team, from declaring it to closing its follow-up actions. Covers outages, harmful behavior reaching customers, runaway cost, corrupted data, security or data exposure, and third-party failures. A person leads and authorizes every production action; the agent investigates read-only, keeps the timeline, proposes mitigations, drafts updates, and repairs the damage only under authorization. Ends in a blameless postmortem with contributing factors. Use when something is broken or causing harm in production, or when a credential or customer data may have been exposed, even if nothing is down.
when_to_use: >-
  Trigger phrases: "se cayó", "está caído", "producción está fallando", "se están enviando mensajes",
  "se disparó el costo", "incidente", "hay un problema en prod", "datos duplicados", "se filtró",
  "subí el .env al repo", "se expuso una llave", "credencial expuesta",
  "production is down", "incident", "outage", "we're sending wrong messages", "cost spike", "leaked a secret", "exposed credentials".
license: MIT
---

# Handle an incident

> Paths that start with `${CLAUDE_PLUGIN_ROOT}` are in this skill's plugin. If that name reached you as it is, it means the folder two levels above the one that holds this file.

Stop the harm first, understand it second, repair what was damaged, and learn without blame.

Four rules hold throughout:

1. **A person leads and authorizes.** The agent never deploys, rolls back, changes production, or sends anything to customers, unless the lead has authorized that specific action. Authorization covers one action, once. It must come from the person: a confirmation the agent writes itself does not count.
2. **The agent never delegates a production action** to another agent, a script, or a scheduled job.
3. **Write the time of everything as it happens.** The timeline is the first thing lost and the hardest to rebuild.
4. **Investigate read-only.** Logs, metrics and queries are read. Nothing changes until it is authorized.

Talk to the person in their language. The incident record follows the language the company declares.

## When this is an incident

Declare an incident when any of these holds:
- it reaches customers;
- a harmful action is under way (messages going out, charges being made);
- data exposure is suspected;
- cost passes the threshold the company instance sets;
- a second person is needed;
- it has gone an hour without being resolved.

**When in doubt, declare.** A bug with no current impact is not an incident: use `resolve-issue`.

## Roles

| Role | Who | What they do |
|---|---|---|
| **Lead** | A person | Sets the severity, authorizes every production action, and decides what is communicated and to whom. Coordinates, and does not fix. Hands the role over explicitly, and stays until the next lead confirms |
| **Agent** | You | Investigates read-only, keeps the timeline, proposes mitigations, drafts updates and the postmortem, and writes the fix as a pull request |
| **Operator** | A person, or the agent once authorized | Carries out exactly the production action the lead authorized, once |

## Severity

| Level | When | Updates |
|---|---|---|
| **SEV1** | Many customers affected, a harmful action under way, data or security exposure, or runaway cost | First update within minutes, then every 30 minutes |
| **SEV2** | Partly affected, a workaround exists, or the harm is already contained | First update, then hourly |
| **SEV3** | No customer impact yet, but coordination is needed | Recorded, with no fixed cadence |

When in doubt, the higher level. **Do not debate severity during the incident:** revisit it in the postmortem. The company instance sets the concrete thresholds, such as the cost per hour that counts as SEV1.

## Before you start

Read the company instance's **incident runbook**:
- the containment levers of each system, with their commands and any ordering dependencies;
- where incidents are recorded, and the channel;
- the severity thresholds and who can lead;
- legal notification duties.

If there is no runbook, keep going with what you can verify. Writing it becomes the first action of the postmortem.

## Steps

**1. Declare.** Open the live incident record from `${CLAUDE_PLUGIN_ROOT}/templates/documents/incident/incident.md`, where the company instance says incidents live, and announce it in the declared channel. Write down the lead, the severity, and the first time in both UTC and local time. From here on, add every event to the timeline as it happens.

**2. Preserve evidence.** Save excerpts of the logs and metrics, read-only, because logs expire. Do this in parallel with step 3. When harm is under way, never let it delay containment.

**3. Stop the harm before understanding it.** Choose the finest lever the runbook offers, in the order of `references/containment.md`:
1. turn the feature off with a flag or an environment variable;
2. pause the job, queue or sending;
3. restore the previous configuration;
4. shift traffic to the previous revision;
5. stop the resource that is costing money;
6. revoke and rotate a credential.

For each proposed action, present:
- what it does;
- the exact command;
- the expected effect;
- how to undo it;
- its risks, including ordering dependencies;
- for a mass action, the count of what it will touch.

The lead authorizes it, the operator runs it, and you verify its effect on the real state, then log it.
*Done when:* the harm has stopped, verified in the real system.

**4. Communicate.** Draft each update as `references/communication.md` describes: what we know, what we don't, and when the next update comes. The person sends it. You never message customers or third parties.

**5. Investigate.** Read-only. Loop through observe, theory, test. When a third party is involved, check its status page and its known issues, climbing the access ladder of the working method (`${CLAUDE_PLUGIN_ROOT}/standard/working-method.md`). Give every hypothesis its confidence and its source.

**6. Fix.** The real fix goes through `resolve-issue`, test first and reviewed. When containment alone cannot hold, a minimal hotfix may go first, with a sensitive-level `review-code` and the lead's authorization to deploy it.

**7. Repair the damage,** which is different from fixing the cause. Follow `references/repair.md`:
- records the incident broke, with a plan run dry first;
- affected customers, counted in aggregate, while the person decides what they are told;
- money, cost, and any legal duty the instance declares.

**8. Verify and resolve.**
- Check what is actually serving.
- Check that the metrics are back at their baseline.
- Check that the harmful action has stopped, with counts that stay stable.

**Resolved** means the business impact has ended. The final update says whether any data was lost.
*Done when:* the lead declares it resolved, and the final update has gone out.

**9. Postmortem.** Always for SEV1 and SEV2, within three to five working days; for SEV3 when it came close. Use `${CLAUDE_PLUGIN_ROOT}/templates/documents/postmortem.md`. It must be:
- **blameless:** look for **systemic causes and contributing factors**, technical and organizational, rather than one root cause, and never "human error" as a cause;
- **specific:** say how the response actually went, including what went well;
- **reviewed:** you may draft it, but someone who did not lead the incident reviews it whenever possible.

**10. Close the actions.** Few actions, each with an owner and a date, and followed until each one is closed. Prevent a repeat in the cheapest form:
- a test or a guard;
- an alert **that someone reads**;
- a lever for that path;
- an update to the runbook;
- or a warn-only rule through the amend-the-standard flow.

Record the time to detect and the time to resolve.
*Done when:* every action is closed or explicitly carried into a ticket with an owner.

## When to stop and ask

| Situation | What to do |
|---|---|
| The obvious mitigation might make things worse | Present that risk, and look for a finer lever |
| Rolling back has an ordering dependency | Present the order, and do not shift traffic first |
| A mass action is about to run | Count what it will touch, and wait for the lead |
| The investigation needs a write | Ask, and give the exact command |
| You are about to message a customer or a third party | Stop. Draft it, and the person sends it |
| The lead is unreachable during a SEV1 | Keep investigating read-only, keep the drafts ready, and escalate through the instance's channel. Take no action in production |

## Known traps

| Trap | What to do |
|---|---|
| The obvious fix is worse than the problem | Check the mitigation's effect before applying it |
| A rollback breaks because of what changed since | Check the ordering dependencies (the runbook) |
| A mass action runs without a count | Count first |
| A well-meant change is made without coordinating | Only the operator acts, and only on authorization |
| Severity or process gets argued mid-incident | Take the higher level, and argue later |
| Escalation is delayed out of reluctance | Escalate early |
| Updates come too often, or silence reads as no progress | Keep the declared cadence, and always say when the next update comes |
| Postmortem actions are never closed | Owner, date, and follow-up until closed |
| An alert nobody reads | Give every alert a named reader, or remove it |
| The agent moves ahead on its own in production | Rule 1, enforced by hooks and credentials, not only by this text |

## What it produces

- The live incident record, with its timeline.
- The mitigations, each with its authorization.
- The fix, through `resolve-issue`.
- A repair plan for the damaged records.
- The postmortem.
- Follow-up actions with their owners.

## Sources

The ideas come from these sources. No text was copied from any of them:
- Google SRE book and workbook: declaring, stopping the bleeding first, roles, handoffs.
- PagerDuty Incident Response documentation (Apache-2.0): severity, the lead who does not fix, update cadence, anti-patterns.
- The Atlassian incident handbook: a single source of truth, stating unknowns, and "resolved" meaning the impact ended.
- John Allspaw, "Blameless PostMortems and a Just Culture" (Etsy, 2012).
- Learning from Incidents (Kitchens 2019, Jones 2021): contributing factors rather than one root cause.
- Anthropic, "How Anthropic secures its AI-native SDLC" (2026-07-21): an incident agent that cannot deploy, and limits drawn on access.
- AI SRE products (Datadog, incident.io, PagerDuty, Cleric, Azure, Rootly): read-only credentials, and human approval for writes.
- LaunchDarkly, on flags during incidents.
- empresa-os: the postmortem format.
- The incident practice of real engineering teams.

The comparison is at `docs/research/2026-12-21-incident-response-prior-art.md` in the team-os repository.
