# Repairing the damage

Fixing the cause stops new damage. Repairing restores what the incident already broke. Both are needed, and the repair is often forgotten.

## Records

- **Count the affected records** with a query, and log it.
- **Write the repair plan:** what will change, in which order, in batches, and how each batch is verified.
- **Run it dry first:** it reports what it would change, and changes nothing. Compare that report with the count.
- **Run it for real only with the lead's authorization,** in batches, verifying each batch.
- **Keep the original dates and provenance** of what is restored, and mark the restored records so they can be told apart.

## Customers affected

- **Count them in aggregate:** how many, which segments. Never paste a list of people into the incident record or a document.
- **The person decides** whether and how they are told. You draft the message.
- **When an action reached them wrongly,** such as a message that should not have gone out, do not send a correction automatically. The person decides.

## Money and cost

- **Charges made wrongly:** the count and the total, and the refund plan for the person to decide.
- **Runaway cost:** what it cost, from the billing data with its date. Record it, so the postmortem and the monthly close can see it.

## Data or security exposure

- **Revoke and rotate any exposed credential** at once. It is containment, not repair.
- **Establish what was exposed, to whom, and for how long,** from logs, read-only.
- **The company instance declares the legal notification duties,** such as notifying an authority within a deadline. The person decides and notifies. You prepare the facts with their evidence, and the timeline.

## Done when

Every damaged record is restored or explicitly accounted for, and the decisions about customers, money and notifications are recorded with who made them.
