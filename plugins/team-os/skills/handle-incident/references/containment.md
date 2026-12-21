# Containment: stopping the harm

## The order of levers

Use the finest lever that stops the harm. A finer lever changes less, is quicker to undo, and touches fewer things that could break.

| # | Lever | When it fits | Typical undo |
|---|---|---|---|
| 1 | **Turn the feature off** with a flag or an environment variable | The harm comes from one feature that has a switch | Turn it back on |
| 2 | **Pause** the job, the queue, the scheduled sending | The harm is a stream of actions: messages, charges, writes | Resume, after checking what queued up |
| 3 | **Restore the previous configuration** (a published rule set, a prompt, a setting) | A configuration change caused it | Re-publish the newer one |
| 4 | **Shift traffic to the previous revision** | A deploy caused it and nothing finer exists | Shift traffic back |
| 5 | **Stop or scale down the resource** | Cost is running away | Restart, or scale back up |
| 6 | **Revoke and rotate the credential** | A secret was exposed | Nothing: a revoked secret stays revoked. Issue a new one |

Some things are never containment: a destructive schema downgrade, deleting data, or deleting a resource to "stop" it. They are irreversible, and they destroy evidence.

## Presenting a mitigation to the lead

Every proposed action carries:

```
Action:   <what it does, in one line>
Command:  <exact command or console steps>
Effect:   <what should change, and how we will see it>
Undo:     <exact command or steps to revert>
Risk:     <what could get worse, including ordering dependencies>
Scope:    <for a mass action, the count of what it touches, from a dry run or a query>
```

Wait for the lead's explicit authorization for this action. Then the operator runs it once, and you verify the effect on the real state: the metric, the queue length, the serving revision, a real record. Log the time, the authorization, the action and the observed effect.

## Ordering dependencies

Before shifting traffic back, check what changed since the previous revision was serving:
- configurations published for the new revision;
- migrated data;
- feature flags that assume new code.

If the previous revision cannot handle them, the rollback itself breaks things. The usual safe order is to restore the configuration first, then shift the traffic. The company instance's runbook lists the known dependencies of each system.

## When the mitigation is unproven

A lever that was never tested may not work, or may cause harm of its own. Prefer a lever the runbook marks as tested. When only an untested one exists, say so to the lead, and propose how to watch its effect closely.
