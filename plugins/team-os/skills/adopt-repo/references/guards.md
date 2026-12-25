# The guards a person meets after adoption

The team-os plugin runs guards before each shell command and each file read or edit of a Claude Code session ([ADR 0028](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0028-write-hooks-as-a-mod-and-the-validator-in-node-with-one-shared-reader.md)). They catch the mistakes of an agent that cooperates. They do not stop someone determined to get around them: pre-commit and CI check the same rules after the fact, and they also cover Codex and OpenCode, which do not run the guards.

## Where they act

- **In an adopted repository,** one whose `AGENTS.md` holds the team-os block, every guard acts. Each guard works out which repository a command acts on, so `git -C ../other add -A` is judged by `other`.
- **Anywhere else,** only the credential guard and the standard guard act. If one of them fails there, the call goes through ([ADR 0031](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0031-outside-adopted-repositories-guard-credentials-and-the-standard-and-let-a-failure-pass.md)).
- **The status line shows which case applies.** It reads `team-os: guards on` in an adopted repository, and `team-os: credentials and standard` anywhere else. If the line is missing, the guards are not running. The plugin may be off or not installed, or mods may be turned off. pre-commit and CI still check.

## What each guard does

| Guard | Rule | When it acts | What happens |
|---|---|---|---|
| Staging | TO-GIT-2 | `git add -A`, `git add .`, `git add *`, `git commit -a` and the like | Refused. The agent stages by path |
| Shared branches | TO-GIT-4 | A force push or a deletion of a branch in `sharedBranches`, a force push without a lease, or a push that rewrites every branch | Refused, with the safe form: a new branch and a pull request, or `--force-with-lease` |
| Skipped hooks | TO-GIT-5 | `--no-verify`, `HUSKY=0`, or `git -c core.hooksPath=…` on the command | Refused once with the reason, then asked |
| Production | TO-WRK-6 | A command that matches a pattern in `production` | Refused once with the reason, then asked |
| Credentials | TO-SEC-1 | A read of a credential file, with `cat`, `grep`, `git diff`, the Read tool and others | The agent sees the names and the length of each value, never the value. `git add` of a credential file is refused |
| The standard | [ADR 0033](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0033-guide-the-agent-once-before-it-edits-the-standard-and-let-the-person-approve-in-the-chat.md) | The agent's first edit to a standard file in a conversation | Refused once, with the instruction to explain the change and wait for the person's approval in the chat. Later edits in that conversation pass |
| Unreadable commands | TO-GIT-2, TO-WRK-6 | In an adopted repository, a git or production command the guards cannot read, such as one built from a variable | Refused once with the reason, then asked |
| A guard that breaks | ADR 0028 | Any error inside a guard, in an adopted repository | Refused, with how to turn the plugin off for that folder |

## Refuse once, then ask

The first time, the agent gets a "no" with the reason, and tells the person in the chat. If the person still wants the command, the agent runs the same command again, and Claude Code shows its permission dialog. In auto mode that dialog shows Claude Code's own text, not the guard's reason. That is why the reason goes to the chat first.

## When a guard is wrong

1. **Something that asks:** approve it in the dialog. Nothing else is needed.
2. **A refusal that should not happen:** tell the core's maintainer. Open an issue with the command and the guard's reason, with any value removed.
3. **To work without the guards in one folder:** add `"enabledPlugins": { "team-os@<marketplace>": false }` to that folder's `.claude/settings.local.json`, with the marketplace the person installed team-os from.

## The note for the team

Put a short note like this in the adoption's pull request, in the team's language:

> From now on, Claude Code checks a few things before it runs a command in this repository. It stages files by path. It does not rewrite the shared branches. It asks before it skips the git hooks or touches production. It never shows the value of a credential. The line `team-os: guards on` under the prompt means the checks are running. If one gets in your way when it should not, tell <the person who adopted the repository>.
