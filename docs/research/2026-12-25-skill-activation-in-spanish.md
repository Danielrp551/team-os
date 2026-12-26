# Which team-os skills trigger on requests written in Spanish

**Date:** 2026-12-25.

**Method.**
- **The suite:** 20 invented requests in Spanish, written the way people on a team type to an agent: informal, sometimes without accents, never naming the skill.
  - two for each of the eight skills;
  - four that no team-os skill should take, three of them close to a skill on purpose.
  - It grew to 25 during the measurement: three regression cases from the blind set and two more negatives, below.
  - The cases are in [`plugins/team-os/evals/activation/`](../../plugins/team-os/evals/activation/), and how to run them is in its [README](../../plugins/team-os/evals/README.md).
- **The tool:** `claude plugin eval` on Claude Code 2.1.358, on the maintainer's Windows laptop, with the plugin at version 0.0.43, and 0.0.44 once two skills were widened ([plugin evals](https://code.claude.com/docs/en/plugin-evals.md), consulted 2026-12-25).
  - Each run is an isolated session with no personal configuration, so only the team-os skills and Claude Code's built-in ones are present.
  - Each case ran 3 times, with `--ablation none`, on the account's default model and then on Sonnet.
  - Each grader is `tool_used: Skill`: it passes when the named skill was invoked, or, for the four negatives, when no team-os skill was.
- **The criterion** ([ADR 0035](../decisions/0035-measure-skill-activation-with-a-plugin-eval-suite-that-ships-in-the-plugin.md)): each positive triggers its skill in at least 2 of 3 runs, and no negative triggers a team-os skill.

**Legend:** [F] fact, from a run · [I] interpretation.

## Results

### The suite, with two models

| Model | Positive cases | Negative cases | Runs where the skill was the first tool called | Time | Cost at list price |
|---|---|---|---|---|---|
| `claude-opus-5-6`, the account default | 16 of 16, each 3 of 3 | 4 of 4, no team-os skill in any run | 48 of 48 | 206 s | 8.64 USD |
| `claude-sonnet-5-6` | 16 of 16, each 3 of 3 | 4 of 4, no team-os skill in any run | 44 of 48; the other 4 within the first three tool calls | 170 s | 3.97 USD |

- [F] **Every request reached its skill in every run, on both models.** No request reached another team-os skill.
- [F] **The skill came first or almost first.** On the default model it was the first tool called in every positive run; on Sonnet, in 44 of 48, and within the first three in the rest.
- [F] **The three requests close to a skill on purpose left the skills alone:** the difference between an ADR and an RFC, a blameless postmortem, and a commit message.
- [F] **Some runs ended at the cap of 4 turns,** all of them after the skill was invoked: nine with `amend-standard` and one with `review-code`, across both models.
- [F] **With Sonnet, one `review-code` run then called Claude Code's built-in `code-review`,** which is what the skill asks for.
- [I] **A perfect score on requests written by an agent that had read the trigger phrases is weak evidence.** That is why the blind set below exists.

### A blind set, written without the skills in view

- **Method:**
  - A fresh subagent wrote 30 requests from what it knows about how a small team talks to a coding agent. It was told nothing about the skills and opened no file. It reported that its context did hold this repository's instruction files and a list of skills, so it was not fully blind.
  - The maintainer's session then labeled each request with the skill it expected, or none. Seven requests had more than one fair answer and were recorded without a verdict.
  - Each request ran 3 times on the default model.
- [F] **Before the change, 20 of the 23 requests with a clear label passed.** None of the 11 requests that needed no skill triggered one. The three misses:

| Request | Expected | Before: runs that reached it |
|---|---|---|
| «subí sin querer el .env con las llaves al repo y ya hice push 😬 que hago» | `handle-incident` | 0 of 3. Claude answered directly, and well: rotate the keys first |
| «es normal que la tasa de conversión haya bajado de 3.2 a 1.9 de un dia para otro? …» | `run-analysis` | 1 of 3 |
| «el dashboard de ventas dice 48,320 en marzo y el reporte que le mandamos al cliente dice 51,900. cual está bien?? …» | `run-analysis` | 1 of 3 |

- [I] **A credential exposed with nothing down did not read as an incident,** though `handle-incident` covers "security or data exposure" and TO-SEC-3 asks to rotate first. Its description ended with "Use when something is broken or causing harm in production".

### Held-out variants, before and after the change

- **Method:** before any change, a second fresh subagent wrote four new requests for each situation behind the misses: a secret where it should not be, a metric that moved a lot, and two figures that disagree. It saw neither the misses' wording nor the change. Some share common words with the new trigger phrases, such as «cuál está bien».
- **The change:**
  - `handle-incident` also applies "when a credential or customer data may have been exposed, even if nothing is down", with trigger phrases such as «subí el .env al repo» and «credencial expuesta».
  - `run-analysis` also covers "whether a change in a number is normal" and "which of two figures that disagree is right", with phrases such as «es normal que haya bajado» and «los números no coinciden».

| Situation | Before | After |
|---|---|---|
| A secret where it should not be: a `.env` pushed, a password in production logs, a token pasted in a chat channel, cloud keys in a screenshot | 1 of 4, only the production logs | 4 of 4, each 3 of 3 |
| A metric moved a lot: is it normal? | 4 of 4 | 4 of 4 |
| Two figures disagree: which is right? | 2 of 4 | 4 of 4, each 3 of 3 |

### After the change, everything together

| Set | Result on the default model |
|---|---|
| The suite, 23 cases with the three misses added | 23 of 23, each 3 of 3; the 4 negatives triggered nothing |
| The held-out variants, 12 cases | 12 of 12, each 3 of 3 |
| The blind set, 30 cases | The three misses now 3 of 3. The 11 requests that need no skill still triggered none |
| The suite of 23 on Sonnet | 23 of 23, each 3 of 3; the 4 negatives triggered nothing |
| Two negatives added after review, close to the widened triggers: advice on keeping a `.env` out of a repository, and a plain count of tickets | 2 of 2, each 3 of 3, on the default model and on Sonnet; no team-os skill |

- [F] **Of the seven requests without a verdict, five went to a skill in every run:**
  - «crea un repo nuevo … con lo mismo que tienen los otros» and «agrega un campo "motivo de cancelación" … que se guarde en la base» went to `build-system`;
  - «la busqueda con el LLM está respondiendo cosas inventadas sobre los planes» and «puedes mejorar lo de los reportes? se demoran demasiado» went to `resolve-issue`;
  - «quiero que el agente conteste los tickets de soporte solo» went to `build-system`.
- [F] **The other two triggered nothing:** a teammate going on leave who alone knows a pipeline, and «deberíamos separar la api en dos servicios … que opinas?».
- [I] **An LLM inventing plan terms to customers** could also be read as harmful behavior reaching customers, which is `handle-incident`. Claude chose `resolve-issue`, which still fixes it, without declaring an incident.

### What it cost

| Run | Runs | Cost at list price |
|---|---|---|
| Pilot, 3 cases | 3 | 0.40 USD |
| Suite of 20, default model | 60 | 8.64 USD |
| Suite of 20, Sonnet | 60 | 3.97 USD |
| Blind set, before | 90 | 10.19 USD |
| Held-out variants, before | 36 | 4.21 USD |
| Suite of 23, held-out and blind, after | 195 | 25.20 USD |
| Suite of 23, Sonnet, after | 69 | 4.64 USD |
| The two added negatives, default model | 6 | 0.46 USD |
| The six negatives, Sonnet | 18 | 0.67 USD |
| **All** | **537** | **58.38 USD** |

A subscription counts these against the account's usage, not as a bill.

## What could not be verified

- **Real requests.** Every request is invented. The first 20 of the suite were written by the session that had read the trigger phrases; the three regression cases and the two later negatives come from fresh subagents. A company instance can add its people's real requests.
- **Other models.** The suite ran on Opus 5.6 and Sonnet 5.6. Haiku and older models were not tried.
- **Codex and OpenCode.** They do not read `when_to_use`, and `claude plugin eval` runs only Claude Code.
