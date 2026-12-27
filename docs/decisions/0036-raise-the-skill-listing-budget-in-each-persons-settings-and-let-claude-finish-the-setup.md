# 0036. Raise the skill listing budget in each person's settings, and let Claude finish the setup

- **Status:** accepted («aprebo,procede», 2026-12-26)
- **Date:** 2026-12-26
- **Decider:** the maintainer

## Context

Building the first company instance on 2026-12-26 showed that the skill listing is tight:
- **Claude Code gives the listing 1% of the context window** by default (`skillListingBudgetFraction`, default `0.01`). When the listing passes it, the descriptions of the least-used skills are dropped first. A skill just installed is among the least used (`skills` and `settings`, consulted 2026-12-26).
- **team-os alone takes about 1,874 tokens** (`claude plugin details`, Claude Code 2.1.358). At a 200k window the budget is about 2,000 tokens. The instance's developer bundle takes about 2,675, before anything the person installed on their own.

So, on a machine with a few other plugins, the team-os descriptions can be the first to go, and the methodologies would stop triggering on their own.

The onboarding also asked each person to edit `~/.claude/settings.json` by hand for `autoUpdate`. That file can hold hundreds of entries, and a hand edit can break it.

What is not known: the window each person's plan gives by default, and how many skills a typical person already has.

## Decision

**The onboarding raises `skillListingBudgetFraction` to `0.02` in each person's user settings, together with `autoUpdate`. The person does not edit the file: they paste one request to Claude, which shows each change before making it.**

## Alternatives considered

### Set the budget in each repository's settings, through `adopt-repo`
Why not: it would cover only adopted folders, and every adoption would repeat it. The listing matters in every folder where the person works. A repository can still set it on top.

### Shorten the descriptions of team-os instead
Why not now: it helps, and it stays a follow-up. But it changes when each skill triggers, so the activation suite must run again ([ADR 0035](0035-measure-skill-activation-with-a-plugin-eval-suite-that-ships-in-the-plugin.md)), and it does not cover the company's own tools.

### Leave the default
Why not: the measured numbers already fill the default budget at a 200k window.

### A script that edits the settings
Why not: a script that rewrites JSON can lose or reorder entries in a large file. Claude edits the exact entries and shows the change first.

## Consequences

- **Good:** the descriptions of every installed skill stay in the listing, so the methodologies keep triggering. The setup ends with one pasted request instead of a hand edit.
- **Bad:** the listing takes up to 2% of the context in every session, instead of 1%. With the bundles measured, that is about 1,000 more tokens.
- **Ties us to:** a Claude Code setting. If it changes name or meaning, the onboarding changes with it.

## How we will know it was wrong

`/context` or `/skill-doctor` on a person's machine shows team-os descriptions dropped even at `0.02`, or a person reports that a methodology stopped triggering on its own after they installed more tools.
