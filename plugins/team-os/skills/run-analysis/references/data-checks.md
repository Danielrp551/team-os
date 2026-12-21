# Checks before believing the data

Run these before interpreting any result. Record each one in the log: what you checked, the query, and the result.

## Source and definitions

- **The authoritative source.** Use the certified table or the semantic layer, and fall back to raw tables only with a reason.
- **Freshness and lag.** When was the data last loaded, and is the period you are reading complete?
- **Definition changes.** Did the metric, a filter or a pipeline change inside the window?
- **Reconciliation.** Does a total match a figure someone already trusts, such as an official report, a dashboard or a finance close?

## Shape of the result

- **Row counts** against expectations. A round number of rows, such as exactly 1,000 or 10,000, is probably a truncated result.
- **Nulls and empty values** in the columns that matter.
- **Duplicates**, and the identity of each entity. One customer may appear under two IDs.
- **Joins:** check the row count before and after each join. A row count that grows usually means a fan-out.
- **Subtotals add up to the total.**
- **Units and currencies** stay consistent.

## Who is missing

- **Survivorship.** Are you only looking at those who stayed, such as customers who are still active?
- **Filters** that silently drop a segment.

## Time

- **Calendar.** The number of days, business days and holidays in each period.
- **Seasonality.** Compare with the same period of a previous cycle.
- **Regime changes.** Do not average across them.

## Red flags

Treat these as errors until proven otherwise:
- a change of more than about 50%;
- a perfectly round figure;
- a rate of 0% or 100%;
- a result that confirms the hypothesis perfectly;
- a trend that breaks without any known event.

## What does not count as a check

- Asking an AI whether it is sure.
- A query that was written but never run, or whose output nobody read.
- A figure copied from a document, when its query is not known.
