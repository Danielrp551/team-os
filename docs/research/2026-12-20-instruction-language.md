# Which language agent-facing content should use

**Date:** 2026-12-20.

**Question.** A Spanish-speaking engineering team talks to its coding agents in Spanish. In practice, the people do not read the skills or the standard: the agents do. In which language should the agent-facing content be written: skills, standards, `AGENTS.md` and `CLAUDE.md`, and hook messages?

**Method.** One research subagent read the sources. The Anthropic multilingual page, the `language` setting, the `when_to_use` field, the skill listing budget and GitHub issue #68086 were then checked directly.

**Legend:** [F] fact with source · [I] interpretation.

## 1. Do models follow English instructions better?

- [F] **Knowledge.** On Global-MMLU, each language is scored as a percentage of the same model's English score. Spanish reaches:
  - 99.8% for Claude Fable 5.2;
  - 99.3% for Opus 5.5;
  - 99.0% for Sonnet 5.5;
  - 98.1% for Haiku 5.5.

  Differences under about 1 point are within measurement noise. The same page recommends stating the response language explicitly in the system prompt. https://platform.claude.com/docs/en/build-with-claude/multilingual-support (consulted 2026-12-20)
- [F] **Instruction language versus task language** (NAACL 2025, https://aclanthology.org/2025.naacl-short.55/). With native, untranslated data, the advantage of English is smaller than once believed, but models "adhere more" to English instructions. The models and languages tested were not verified.
- [F] **An English system prompt versus a translated one** (arXiv 2512.02841, December 2025). The English prompt scored slightly worse, with more variance. Only small open models were tested.
- [F] **Latent English.** Logit-lens work (arXiv 2502.15603, February 2025) shows representations close to English appearing before the output language. Only four open models from 2024 were tested, and Spanish was not among the languages.
- [I] For recent Claude models, the Spanish penalty on knowledge is at most 2 points, and at most 1 for the large models. No controlled study of long agentic instructions in Spanish with frontier models was found.

## 2. Token and character cost

- [F] One third-party measurement used Anthropic's token-count endpoint on a single 94-word English passage translated into 107 Spanish words. Spanish used 1.59 times the tokens on Sonnet 4.6 and Haiku 4.5, and 1.45 times on Opus 4.8. https://dev.to/savi444/tokens-per-word-gpt-5-vs-claude-vs-gpt-4-measured-across-7-languages-4419 (a small sample and a single author)
- ✔ Claude Code's skill listing has a character budget of 1% of the context window. When the listing overflows, descriptions are dropped, starting with the least-used skills. https://code.claude.com/docs/en/skills.md (consulted 2026-12-20)
- [I] Longer descriptions mean fewer skills keep their descriptions on machines with many plugins installed.

## 3. Skill activation across languages

- ✔ `when_to_use` adds "trigger phrases or example requests" to the description, within the 1,536-character cap. The documentation says nothing about language. https://code.claude.com/docs/en/skills.md
- ✔ GitHub issue `anthropics/claude-code` #68086 (opened 2026-06-12, closed 2026-07-25 as not planned). A Traditional Chinese user reported that no skill with English trigger phrases fired for 45 days. It is anecdotal, not measured.
- [F] **Tool calling across languages** (arXiv 2601.05101 and 2601.05366, January 2026):
  - queries in a non-English language lower accuracy;
  - English tool descriptions perform better than translated ones;
  - most of the models tested were open.

## 4. Practice

- ✔ Claude Code's `language` setting is passed verbatim to the model as an instruction to always answer in that language. It can go in any settings file. https://code.claude.com/docs/en/settings-reference.md
- [F] **Reports of agents drifting into English** after long English context, for example `anthropics/claude-code` issue #46846. Blogs from Brazil and Japan recommend combining the `language` setting with a line in `CLAUDE.md`.
- [F] **Teams that write instructions in their own language** report that it works, but none of them measured it.
- [F] **The large skill libraries** (anthropics/skills, obra/superpowers) are written in English, and their READMEs say nothing about other languages.

## Synthesis

[I] Write in English everything the agent reads, set the response language explicitly with `language`, and put the team's real Spanish phrasing in `when_to_use`. The main risk is not comprehension but response-language drift and missed activations, and both have documented mitigations. Before relying on it, test skill activation with real Spanish requests.

## Not verified

- Long-instruction-following benchmarks by language for 2026 frontier models.
- The Spanish token ratio for Claude 5.x tokenizers. There is no official figure per language.
- Whether skill selection is lexical or semantic. This is a community claim, not confirmed.
- Public examples from teams in Spain, Latin America or Germany.
