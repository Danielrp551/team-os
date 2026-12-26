# Evals of the team-os plugin

`claude plugin eval` runs these cases. Each case is a request a person might type, plus a grader that checks what Claude did with it ([ADR 0035](../../../docs/decisions/0035-measure-skill-activation-with-a-plugin-eval-suite-that-ships-in-the-plugin.md)).

## The activation suite

[`activation/`](activation/) checks that each skill triggers on requests written in Spanish, the way people on a team type them, and that ordinary requests leave the skills alone.

- **One folder per skill, with two requests each.** Their grader passes when that skill is invoked.
- **Three more requests came from a blind set** that missed their skill until its triggers were widened ([research note](../../../docs/research/2026-12-25-skill-activation-in-spanish.md)). They stay as regression cases, one in `handle-incident` and two in `run-analysis`.
- **[`none/`](activation/none/) holds six requests that no team-os skill should take.** Five of them sit close to a skill on purpose: a concept to explain, a small writing task, advice on keeping secrets out of a repository, or a plain count.
- **The requests are invented and never name the skill.** This repository is public, so none comes from a real person.
- **Every grader is `tool_used: Skill`.** It reads the transcript and calls no judge model, so the only cost is the runs themselves.

### Run it

From `plugins/team-os/`:

```
claude plugin eval . --tag activation --trust-plugin --runs 3 --ablation none --threshold 0.66 --no-publish --max-cost-usd 15 -j 4
```

- **`--ablation none`** runs the cases with the plugin only. A skill cannot be invoked without the plugin, so a baseline would add cost and measure nothing.
- **`--threshold 0.66`** means a case passes when it scores at least 2 of 3 runs.
- **Results stay local**, in `evals/results/`, which git ignores.
- **Some runs end with "Reached maximum number of turns".** The cap of 4 turns is low on purpose: a skill is almost always the first tool Claude calls, and always within the first three, so the later turns add cost and nothing else. The grader still reads what the run did.

A company instance can run the same suite against the core it installed. The docs say a plugin named this way runs the cases of its installed copy ([plugin evals](https://code.claude.com/docs/en/plugin-evals.md), consulted 2026-12-25); this was not run:

```
claude plugin eval team-os@<company>-team-os --tag activation --trust-plugin --runs 3 --ablation none --threshold 0.66 --no-publish --max-cost-usd 15
```

### When it passes

- **Each request in a skill's folder triggers that skill in at least 2 of 3 runs.**
- **No request in `none/` triggers a team-os skill in any run.** The command's threshold does not check this, because a negative case passes at 0.66 too, so read the scores of `none/` in the summary: each must be 1.00.

### When to run it

- A skill's `description` or `when_to_use` changes, or a skill is added. A new skill also gets two requests here, and its name joins the pattern of each grader in `none/`, which lists the skills by name.
- A request that reached the wrong skill, or none, in real use. Add it here before widening the skill's triggers, so the fix is measured.
- The default model of Claude Code changes.

Every case here carries the tag `activation`, which `--tag activation` selects. A full run takes about five minutes. It costs about 10 USD at list price on the default model and about 5 on Sonnet, which a subscription counts against its usage.

### What it does not cover

- **Codex and OpenCode.** They do not read `when_to_use`, and `claude plugin eval` runs only Claude Code.
- **Whether the skill then does its work well.** This suite checks only that the skill was invoked.
