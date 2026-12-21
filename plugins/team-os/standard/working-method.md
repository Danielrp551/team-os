# Working method: analyze, review, research, propose

Every team-os methodology follows the same four moves. Each methodology says which of its steps carries each move, and which research level it usually needs. This file says, once, what each move means ([ADR 0015](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0015-research-with-judgment-as-a-shared-step.md)).

| Move | What it means |
|---|---|
| **Analyze** | Understand what is asked, and see the problem for yourself: the request, the acceptance criterion, a reproduction, or a measurement of the real state |
| **Review** | Read what exists before changing it: the code, the data, the standard and past decisions. Keep reading until you can explain the cause or the gap |
| **Research** | When the case calls for it, learn how others solved this kind of problem |
| **Propose** | Write what you will do and why, with the alternatives, and let the person decide what is theirs to decide |

Facts carry their source and their date. Opinions are marked as opinions.

## Research

Research comes **after** review. Without knowing the cause, you research the symptom and find answers to another problem.

One exception belongs to review itself. When the cause leads into code that is not ours (a library, an external service, a platform), check whether it is a known bug of that dependency: its changelog, its issue tracker, its release notes. The known bug is often the cause.

### When to research

Research when at least one of these holds:

| Signal | Example |
|---|---|
| The cause lives in something that is not ours | A webhook that a provider delivers twice |
| The fix has more than one reasonable form, and choosing wrong is costly | Concurrency, performance, data integrity |
| Others have solved this kind of problem well before | Idempotency, retries, time zones, queues |
| It touches domain rules that come from outside: an industry or a regulator | How a fee is computed, how consent is recorded |
| It touches a risk surface | Security, money, production data |
| A fix has already failed | The second attempt should know more than the first |

**Do not research** when the cause is in our own code and the fix is evident and unique, such as two calls in the wrong order or a color change on a screen. Write that decision down in one line, for example: `No research: local cause, single fix.` A reviewer then sees that the question was asked, and if the fix later fails, the line shows where the judgment went wrong.

### How deep

| Level | When | What it covers |
|---|---|---|
| **0. None** | The cause is local and the fix is unique | Only the one-line decision |
| **1. Quick** | One signal, low risk | Whether it happened to us before, and the dependency's official documentation, changelog and known issues |
| **2. Comparative** | Several signals, or risk | How similar systems, open-source projects and domain experts solve it. At least two or three independent sources |
| **3. State of the art** | The problem is about ML, LLMs or algorithms, or no settled practice exists | A literature review: survey first, several sources, citation snowballing, verification of each claim. Use a literature-review skill if one is installed |

When research grows beyond what the methodology at hand can hold, the work has changed kind. Say so, and propose the methodology that fits.

### Where to look, in order

1. **What we already have**, because it is cheapest and most specific: similar code that works, past tickets, pull requests, decision records and incidents. Add the company brain if one is installed.
2. **The dependency:** its official documentation, changelog and issue tracker, each consulted with a date.
3. **Outside:** similar systems, open-source repositories, experts and regulation.

The **domain sources** belong to each company and are listed in its instance. A payments company lists payment systems and their standards; a health company lists clinical systems and health regulation. The core only says: consult the domain sources your instance declares.

### What it produces

A **Research** section inside the proposal. For each finding it records:
- what was found, with its source and the date it was consulted;
- the decision, and why:
  - **adopt**: as is;
  - **adapt**: say what changes for our case;
  - **discard**: say why it does not apply.

Keep facts and opinions apart. If the research changes what was going to be done, the person sees the cause, the findings and the proposal together before deciding.

### Who does it

Level 2 and above runs in a subagent with read and web tools, which returns only its findings. That keeps the session free of intermediate material. Levels 0 and 1 are done in the session itself.
