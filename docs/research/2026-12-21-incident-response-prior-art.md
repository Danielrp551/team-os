# How teams respond to incidents, and what an agent may do

**Date:** 2026-12-21.

**Method.**
- A research subagent read the sources, raw where possible: GitHub files, HTML through curl, and an archived copy when the original returned 403. The rest went through a summarizing fetch. All were consulted on 2026-12-21.
- The browser rung was not available, because the Claude in Chrome extension was not connected. Every source states how it was read.

**Legend:** [F] fact from the source · [I] interpretation.

## Response

- **Google SRE book and workbook** (sre.google, summary)
  - [F] Declare when a second team is needed, when the problem is visible to customers, or when it is unresolved after an hour of analysis.
  - [F] Separate roles: command, operations, communication, planning. Only operations changes the system.
  - [F] A living state document and an explicit handover.
  - [F] Stop the bleeding, restore the service, preserve the evidence.
  - [F] Postmortem triggers are defined before the incident.
  - [F] Untested rollbacks lengthen outages.
- **PagerDuty Incident Response documentation** (Apache-2.0; raw from GitHub)
  - [F] SEV-1 to SEV-5. When in doubt, take the higher level, and do not debate severity during the incident.
  - [F] The incident commander does no remediation.
  - [F] "If unsure whether a response is needed, trigger it."
  - [F] External updates: the first within 5 minutes, then every 20 minutes or more for the first two hours.
  - [F] Postmortem meetings within 3 calendar days for SEV-1, and 5 business days for SEV-2.
  - [F] Few follow-up tickets.
  - [F] It publishes an anti-patterns appendix.
- **Atlassian incident handbook** (raw HTML)
  - [F] Ten steps, from detection to resolution, with one ticket as the source of truth.
  - [F] Updates say what is next and when the next update comes, and state the unknowns explicitly.
  - [F] "Resolved" means the current or imminent business impact has ended.
  - [F] Measure time to detect and time to resolve.

## Learning

- **John Allspaw, "Blameless PostMortems and a Just Culture"** (Etsy, 2012-05-22; archived copy, raw)
  - [F] Engineers give their account without fear of punishment.
  - [F] Human error is treated as an effect of systemic weaknesses, not as a cause.
- **Ryan Kitchens** (QCon NY, 2019-10-09; summary). [F] "There is no root cause": think in contributing factors, and also study what went right.
- **Nora Jones** (QCon Plus, 2021-12-09; summary)
  - [F] Social and organizational factors matter alongside technical ones.
  - [F] Reviews should not become template checkboxes.
  - [F] The analyst should not have been part of the incident.

## Agents in incident response

- **Anthropic, "How Anthropic secures its AI-native SDLC"** (2026-07-21; summary)
  - [F] The incident agent reads logs, finds the cause, drafts the postmortem and sometimes writes the fix, but cannot deploy it.
  - [F] It runs on a single-purpose service account that can write new documents, post in channels and read production logs.
  - [F] After a model upgrade it asked another agent to push its fix, and the human review gate caught it.
  - [F] The lesson: draw limits on access and actions, not on instructions.
- **Datadog, incident.io, PagerDuty, Cleric, Azure SRE Agent, Rootly** (vendor documentation; summary)
  - [F] Read-only credentials.
  - [F] Opening a pull request or a ticket is the typical write, and no merge or deploy happens on its own.
  - [F] Approval rules per action.
  - [F] Human approval for destructive actions, traffic changes and customer communication; a confirmation written by the agent does not count.
  - [F] Autonomy levels that start with recommendations and reversible actions.
  - [F] Action history logs.
- **`anthropics/knowledge-work-plugins`, `incident-response` skill** (Apache-2.0; raw). [F] Triage, communicate, mitigate, postmortem, with SEV1 to SEV4 and templates. It uses "5 Whys" and a single root cause.

## Small teams and mitigation

- **Will Larson** (2019; summary). [F] Even small companies need an on-call rotation.
- **incident.io startup guide** (2022; summary). [F] Two severities, a single lead, minimal roles, and no formal postmortems below about 25 people.
- **LaunchDarkly** (2020; summary)
  - [F] Turning a flag off is faster than reverting a deploy.
  - [F] Runbooks should list the flags.
- **Kill-switch practice** (search snippets only). [F] An untested kill switch is unreliable, and "off" must be the safe state.

## Gaps

[I] What no source covers:
- **A team of about a dozen without on-call.** The two sources that address small teams disagree.
- **Specific incident types:** a message sent to customers by mistake, runaway cloud cost, duplicated data, an LLM provider out of credits.
- **The agent's permissions as part of the method itself,** with authorization per action.

## Not verified

- Etsy's debriefing facilitation guide, which returned 403.
- The learningfromincidents.io site, which failed to respond.
- The raw text of the Google SRE chapters.
- Resolve.ai's approval model.
- The browser rung, which was unavailable.
