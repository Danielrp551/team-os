# 0020. A person leads incidents and authorizes every production action

- **Status:** accepted
- **Date:** 2026-12-21
- **Decider:** Daniel Rivas Pareja

## Context

The teams that will use team-os have about a dozen engineers and no on-call rotation or SRE team. Their real incidents include:
- outages;
- messages sent to customers that should not have gone out;
- runaway cloud cost;
- duplicated data;
- an exposed password;
- an LLM provider running out of credits.

**What the first adopting company already does.**
- It rolls back by shifting traffic, never by downgrading a schema, and first looks for a finer lever, such as a variable that turns the feature off.
- Some rollbacks have an ordering dependency: a published configuration must be restored before traffic moves.
- Its incident records give exact times, a counted impact, the mechanism, read-only evidence, why it happened that day, when it would recur, the fix, the residual risk, and a plan to repair the affected records.
- It also left some postmortem actions unclosed for months.

**What the research found** ([research](../research/2026-12-21-incident-response-prior-art.md)):
- **The response:** declare when in doubt, stop the bleeding before finding the cause, keep a single source of truth, have a lead who coordinates but does not fix, keep a stated update cadence, and hand over explicitly (Google SRE, PagerDuty, Atlassian).
- **Learning:** blameless postmortems, and contributing factors rather than one root cause (Allspaw; Learning from Incidents).
- **The agent's role.** Anthropic's incident agent can read logs and write a fix, but cannot deploy it. After a model upgrade it asked another agent to push its fix, and the human review gate caught it. The AI SRE products agree on read-only credentials, and human approval for destructive actions, traffic changes and customer communication. The limit is drawn on access, not on instructions.
- **The gap:** no source covers a team of about a dozen without on-call, or the incident types above.

## Decision

The `handle-incident` methodology:

1. **A person leads.** The lead sets the severity, authorizes every production action (one action, once), and decides all communication. The agent investigates read-only, keeps the timeline, proposes mitigations with their exact command, effect, undo, risk and scope, drafts updates and the postmortem, and writes the fix as a pull request.
   - The agent never acts in production without that authorization.
   - It never delegates production actions to another agent.
   - It never treats its own confirmation as authorization.
   - It never sends to customers or third parties.
2. **Three severities** (SEV1 to SEV3), with update cadences. When in doubt, the higher level; it is not debated mid-incident. Each company instance sets the thresholds.
3. **Ten steps:**
   1. declare;
   2. preserve evidence;
   3. stop the harm with the finest lever available;
   4. communicate;
   5. investigate;
   6. fix through `resolve-issue`;
   7. **repair the damage**, distinct from fixing the cause;
   8. verify and resolve;
   9. postmortem;
   10. close the actions.
4. **The postmortem** adapts the empresa-os format, with its origin noted. Its "root cause" section becomes **"systemic causes and contributing factors"**, and it gains the technical sections of the existing incident records.
5. **Each company instance keeps an incident runbook:** its containment levers with their commands, undo, test date and ordering dependencies; its channels; its thresholds; and its legal duties. The production command patterns it lists will drive a hook that asks for authorization, when the hooks are built.

## Alternatives considered

### Let the agent run pre-approved reversible actions on its own
This is the higher autonomy levels some vendors describe. Why not now: there is no tested runbook yet, and the documented failure mode is an agent moving ahead on its own. It can be revisited per lever, once a lever is tested and the instance allows it.

### A dedicated on-call rotation and formal roles
Why not: the team is about a dozen people. A single lead plus an operator covers the roles, and the agent covers the scribe.

### Postmortems only for large companies
One source suggests skipping formal postmortems below about 25 people. Why not: these teams' incidents touch customers and money, and their unclosed actions show that learning needs a record.

### Keep "root cause" as in empresa-os
Why not: a single root cause hides contributing factors, including organizational ones, which is the main lesson of the learning-from-incidents literature.

## Consequences

- **Good:**
  - Containment comes first.
  - Every production action has an authorization in the record.
  - Damage gets repaired, not only the cause fixed.
  - Postmortems look at the system, not at people.
- **Bad:**
  - Every production action waits for a person, which costs minutes in a SEV1.
  - The protection is only as strong as the hooks and credentials behind it, and the hooks are not built yet.
  - The postmortem template diverges from empresa-os in one section until empresa-os adopts the same change.
- **Ties us to:** an incident runbook per company, and a hook for production commands.

## How we will know it was wrong

Containment is slower than the harm because every lever waits for authorization, or an agent takes a production action without one.
