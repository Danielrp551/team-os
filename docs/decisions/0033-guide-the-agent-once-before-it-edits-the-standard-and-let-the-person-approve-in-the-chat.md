# 0033. Guide the agent once before it edits the standard, and let the person approve in the chat

- **Status:** accepted
- **Date:** 2026-12-24
- **Decider:** the maintainer
- **Supersedes:** in part, [0027](0027-amend-the-standard-through-one-classified-recorded-flow.md) and [0031](0031-outside-adopted-repositories-guard-credentials-and-the-standard-and-let-a-failure-pass.md): the hook that answers "ask" before every edit to a standard file. The rest of both records stands.

## Context

- ADR 0027 asks for a hook that answers "ask" on any edit to a standard file, at any level. ADR 0031 extends it to every folder.
- D-8 of the hooks initiative refuses each ask once first, so that in auto mode the agent reads the reason, which the dialog hides.
- **Known on 2026-12-23:**
  - In a real session on Claude Code 2.1.355, the guard did what those records say: the first edit to a standard file was refused naming ADR 0027, and the repeat became the dialog.
  - One amendment usually edits the same file several times: the rule, its History line, the area's index.
  - `amend-standard` already has the person confirm the final text in the conversation before it edits.
  - The validator's amendment checks flag, in CI, a rule changed without a dated History entry (AMD-01).
- The maintainer weighed one dialog per edit, then one per file, and found both "recontra ineficiente": the approval that matters is the person's in the chat, where the agent explains each change. A dialog on top asks the same person to approve the same thing again.

## Decision

The standard guard asks the person nothing. The first time in a conversation, in each agent loop, that the agent edits a file of the standard, the edit is refused with what to do:
- explain each change to the person, with its final text;
- wait for their approval in the chat;
- then make the edits through `amend-standard`.

After that, its edits to the standard in that conversation pass. The guard covers the header files, the project standard's path, `.team-os/adoption.json` and the team-os block, through Edit, Write and the shell.

## Alternatives considered

### Ask before every edit (ADR 0027 and ADR 0031 as written)
Why not: one amendment meant several refusals and several dialogs for a change the person had already approved in the chat. Dialogs that repeat get approved without being read, which ADR 0031 named as the sign it was wrong.

### Ask once per file and per conversation
Why not: still a dialog per file, on top of the approval in the chat. The maintainer found it just as manual.

### No guard at all
Why not: an agent that decides on its own to loosen a rule would edit it with no one told. The single refusal makes a cooperating agent stop and ask first.

## Consequences

- **Good:**
  - The person approves a change once, in the conversation, where its text and its reason are.
  - No dialog interrupts an amendment, however many files it touches.
- **Bad:**
  - An agent that ignores the instruction can retry and edit unasked.
  - Within a conversation, edits after the first are not looked at by the guard.
  - The backstop is CI's amendment checks, which run after the fact and, on GitHub Free, do not stop a merge.
- **Ties us to:** the agent following the guard's instruction. The guards catch a cooperating agent's mistakes, not someone set on getting past them, as the hooks' spec says.

## How we will know it was wrong

- A change to a rule reaches a merge without the person's approval in the conversation, or without its History entry.
- Or agents routinely retry past the instruction instead of asking.
