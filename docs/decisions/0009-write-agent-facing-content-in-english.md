# 0009. Write agent-facing content in English and answer people in their language

- **Status:** accepted
- **Date:** 2026-12-20
- **Decider:** Daniel Rivas Pareja

## Context

The first teams are Spanish-speaking and talk to their agents in Spanish. In practice, the people do not read the skills or the standard: the agents do. The language of each piece should follow who actually reads it ([research](../research/2026-12-20-instruction-language.md)).

- **Comprehension is not the issue.** On Global-MMLU, Spanish scores 99.3% of English for Claude Opus 5.5, 99.0% for Sonnet 5.5 and 98.1% for Haiku 5.5. Anthropic notes that differences under about 1 point are noise (`platform.claude.com/docs/en/build-with-claude/multilingual-support`, consulted 2026-12-20). That benchmark measures knowledge, not instruction following. A NAACL 2025 paper reports that models adhere more to English instructions: weak evidence, from models that were not frontier ones.
- **Space is.** Claude Code loads skill names and descriptions under a budget of 1% of the context window, measured in characters. When the listing overflows, it drops descriptions, starting with the least-used skills (`code.claude.com/docs/en/skills.md`, consulted 2026-12-20). Spanish text runs longer: in the one third-party measurement found, 94 English words became 107 in Spanish, and 1.45 to 1.6 times the tokens.
- **The documented failures are of two kinds:**
  - Agents drift into English after long English context (`anthropics/claude-code` issue #46846).
  - Skills fail to trigger when the person writes in another language. Issue #68086 is an anecdotal report, closed as not planned.
- **The documented fixes:**
  - The `language` setting is passed verbatim to the model as an instruction to always answer in that language, and it can be set in any settings file (`code.claude.com/docs/en/settings-reference.md`).
  - The `when_to_use` field exists for "trigger phrases or example requests" (`code.claude.com/docs/en/skills.md`).

## Decision

| Piece | Who actually reads it | Language |
|---|---|---|
| Skill bodies, the standard, `AGENTS.md` and `CLAUDE.md`, subagent prompts, hook messages | The agent | English |
| Skill names | The agent invokes them; people sometimes type them | English |
| Skill `description` | The agent, matching it against what the person asked in Spanish | English, with Spanish trigger phrases in `when_to_use` |
| The agent's answers, explanations and questions | The person | The person's language, set with `language` in each repository's `.claude/settings.json` |
| What a person reads to approve or decide in a company's repositories (pull requests, decision records, postmortems) | People approving, and agents | Each company sets it in its instance |
| Code | Both | English |
| This repository (README, docs, decision records, status, commits) | Agents and outside readers | English |

Before v1 closes, 15 to 20 real requests written in Spanish are run against the skills to check which ones trigger, and `when_to_use` is adjusted where needed.

## Alternatives considered

### Everything in Spanish
This was the first proposal. Why not: it takes more of the skill listing budget, has slightly weaker adherence evidence, departs from how the large skill libraries are written, and the people do not read it anyway.

### Everything in English, answers included
Why not: it fights the moments when a person does read: an explanation from the agent, a pull request under review.

### Everything in both languages
Why not: copies drift, as diverged agent instruction files already showed.

## Consequences

- **Good:** the content fits how work is actually done, more skills fit the listing budget, and the core can be read beyond Spanish-speaking teams.
- **Bad:** a person who wants to read a skill reads it in English. This is mitigated because each methodology is explained to the maintainer in Spanish before approval, and any agent can explain a skill on request. empresa-os stays in Spanish, so the author's two public tools differ.
- **Ties us to:** the `language` setting in adopting repositories, and the activation test before v1.

## How we will know it was wrong

The activation test shows Spanish requests failing to trigger English skills even after `when_to_use` is tuned, or agents keep answering in English despite the `language` setting.
