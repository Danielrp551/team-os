# Products that use LLMs

Level: core · Prefix: TO · Owner: the team-os maintainer
Scope: how a product that calls a language model publishes and verifies behavior changes, keeps identity and untrusted content in their place, evaluates before publishing, limits cost, keeps prompts free of market data, and pins its model. It holds for any provider.

The key words MUST, MUST NOT, SHOULD, SHOULD NOT and MAY in this document are to be interpreted as described in BCP 14 (RFC 2119, RFC 8174) when, and only when, they appear in all capitals.

Which provider and model a company uses, and what data it may send to them, are declared under DCL.

### TO-LLM-1 · A behavior change is done when the published version is read back

- **Rule:** A change of behavior, to a prompt, a tool, a rule, a taxonomy or the model, MUST NOT be reported as done until the version published in production has been read back.
- **Why:**
  - In the first adopting company, a deploy finished green while the old behavior was still being served (project standard, 2026-10-27).
  - This is [TO-WRK-4](work.md#to-wrk-4--verify-against-the-real-state-and-give-every-figure-its-query), applied to prompts and models.
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every behavior change of an LLM feature
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-LLM-2 · Identity and scope come from the code, never from the model

- **Rule:** A tool that the model calls MUST receive identity and scope from the code: the customer, the country and the brand. Arguments the model proposes MUST be validated. A deterministic guard MUST run before any external effect.
- **Why:**
  - The first adopting company's standard: the model is not a source of identity (2026-10-27).
  - Excessive Agency is LLM06 of the OWASP Top 10 for LLM Applications 2025 (genai.owasp.org, consulted 2026-12-21).
  - Anthropic recommends least privilege, so that a successful injection can do minimal damage ("Mitigate jailbreaks and prompt injections", platform.claude.com, consulted 2026-12-21).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every tool an LLM can call
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-LLM-3 · Third-party content reaches the model only as a tool result

- **Rule:** Third-party content, such as emails, web pages, documents and tool output, MUST reach the model only inside tool results, labeled with its source. It MUST NOT be placed in the system prompt. The system prompt MUST state that such content is data and never overrides instructions.
- **Why:**
  - Anthropic: "Put untrusted content only in tool results". Tell the model what the content is and where it came from, and state the policy in the system prompt ("Mitigate jailbreaks and prompt injections", platform.claude.com, consulted 2026-12-21).
  - Prompt Injection is LLM01 of the OWASP Top 10 for LLM Applications 2025.
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every LLM feature that reads third-party content
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-LLM-4 · A prompt or model change is evaluated before it is published

- **Rule:** A change to a prompt or a model MUST be evaluated before it is published. The evaluation MUST run on the real path, against cases that mirror real use, including edge cases, with a measurable success criterion.
- **Why:**
  - In the first adopting company, the simulator and the live path diverged silently, so an evaluation on the simulator did not prove live behavior (project standard, 2026-10-27).
  - Anthropic's eval design principles: "Be task-specific", mirroring the real-world task distribution with its edge cases, and "Automate when possible" ("Define success criteria and build evaluations", platform.claude.com, consulted 2026-12-21).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** to build: an evaluation that runs before a prompt or model is published
- **Applies to:** every prompt and model change
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-LLM-5 · The final check goes through the real entry point, and looks at the effect

- **Rule:** The final verification of an LLM feature MUST be a conversation through its real entry point. It MUST use synthetic customers that never reach real ones. It MUST check the outgoing effect, not only the model's turn.
- **Why:** In the first adopting company, a turn looked right while its message never left (project standard, 2026-10-27).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every LLM feature with an external effect
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-LLM-6 · Cost has limits we set

- **Rule:** An LLM feature MUST run under spend and rate limits that the team sets, per environment or per customer. A warning MUST fire before the provider's credit or limit runs out. A degraded mode MUST take over when it does.
- **Why:**
  - In the first adopting company, on 2026-10-14, the LLM provider's credit ran out, and every bot went silent for 14 hours (project standard, 2026-10-27).
  - Anthropic offers monthly spend limits and rate limits per workspace, with email notifications ("Workspaces", platform.claude.com, consulted 2026-12-21).
  - Unbounded Consumption is LLM10 of the OWASP Top 10 for LLM Applications 2025.
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** to build: a credit and spend warning
- **Applies to:** every LLM feature
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-LLM-7 · A prompt fixes no market or brand

- **Rule:** A prompt MUST NOT fix a market or a brand. Its language and its brand text MUST come from data.
- **Why:**
  - In the first adopting company, an agent for a second country could not be published, because the only registered language was the first country's (project standard, 2026-10-27).
  - This is [TO-COD-3](code.md#to-cod-3--no-market-data-written-in-the-code), applied to prompts, which often live as data rather than code.
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every prompt
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-LLM-8 · The model is pinned, and its retirement is watched

- **Rule:** An LLM feature MUST declare the exact model identifier it uses, in a form the provider documents as fixed. Changing the model is a behavior change and MUST go through [TO-LLM-4](#to-llm-4--a-prompt-or-model-change-is-evaluated-before-it-is-published). The model's deprecation and retirement dates MUST be tracked before they arrive.
- **Why:**
  - Anthropic: every Claude model id is a pinned snapshot. Models are deprecated and then retired, and requests to a retired model fail ("Models overview" and "Model deprecations", platform.claude.com, consulted 2026-12-21).
  - After a model upgrade, Anthropic's own incident agent changed its behavior ("How Anthropic secures its AI-native SDLC", claude.com/blog, 2026-07-21).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** to build: a warning when a declared model approaches its retirement date
- **Applies to:** every LLM feature
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).
