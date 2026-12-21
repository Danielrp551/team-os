# Framing and the driver tree

## Questions that frame an analysis

1. **What is the question, verbatim?** Who asked it, and when?
2. **What will be decided with the answer?** What would the person do differently depending on the result? If nothing would change, the analysis is not needed. Say so.
3. **Population:** who or what is counted, and who is left out on purpose.
4. **Window and comparison point:**
   - which period is compared with which;
   - why that pair. Use the same period of the previous year, the previous comparable period, or the forecast.
5. **Definitions:** each metric, its unit, its source table or semantic layer, and who owns the definition.
6. **What counts as an answer:** the precision the decision needs. A direction, an order of magnitude, or a number within a band.

## The day-one answer

Before you query anything, write the answer you would give today and the two or three hypotheses behind it. Writing them first does two things:
- it makes the analysis a test, not a search for a story;
- it gives the person something to react to early.

Revise it as evidence arrives, and keep the earlier versions in the log.

## The driver tree

Break the metric into parts that multiply or add up to it, so that every change of the total belongs to exactly one branch. An example for transaction volume:

```
volume = active customers × transactions per active customer × average ticket
         ├── active customers = retained + reactivated + new − churned
         ├── transactions per active customer (by channel, by segment)
         └── average ticket (price, and the mix of product or segment)
+ a branch that is always there: "the data is wrong"
  (a pipeline change, a definition change, lag, duplicates, truncation)
```

Rules for a good tree:
- **No overlaps and no gaps** between the branches at each level.
- **Each leaf can be measured** with a query you can name.
- **Ratios need their numerator and denominator.** Contributions to a change are computed on additive quantities.

## Pruning

Rank the branches by how much of the change they could explain and how cheap they are to check. Explore the likely and cheap ones first. Write down the branches you will not explore, and why. An unexplored branch you never mentioned looks like one you forgot.
