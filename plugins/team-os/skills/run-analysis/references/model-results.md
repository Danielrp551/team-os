# Analyzing results: models, pilots, experiments, forecasts

## Start from the business criterion

Before any model metric, state the business result the model, the pilot or the forecast was meant to move, and the threshold that would count as success. A good offline metric that moves nothing in the business is a negative result.

## Models

- **Against a baseline.** Compare with the simplest reasonable alternative: the previous model, a rule, the average. Use the best error that is realistically achievable as the reference, when it is known.
- **Error by segment.** Read a sample of the errors and group them into categories. Report the error for each segment and each time period, not only the overall figure.
- **Leakage.** Check that no feature carries information from after the moment of prediction, and that the split is by time when the model will predict the future. A random split can inflate results.
- **Offline against online.** A metric measured on historical data does not prove the effect in production. Say which one you have.
- **One primary metric,** plus the guardrails that must not get worse.

## Pilots and experiments

- **Against a control or a holdout.** Without one, the result is an association, not an effect.
- **Stratify before comparing.** When the treated group differs from the control, for example by carrying more risk, a raw comparison misleads. Read the result stratum by stratum.
- **Sample-ratio checks.** Do the groups have the sizes the design intended? If not, look for the bug before reading any result.
- **Too good to be true** is usually a bug in the logging or in the assignment. Rule that out first.

## Actual against forecast

When a target or a forecast was missed, reconcile the two and assign each part of the gap to one cause:

| Part of the gap | Question |
|---|---|
| **Inputs and assumptions** | Were the forecast's assumptions wrong, such as volumes, prices, seasonality or mix? |
| **Execution** | Did what was supposed to happen actually happen: the reach, the conversion, the timing? |
| **The model itself** | Given the actual inputs, would the model have predicted the actual result? |
| **Noise** | Is the gap inside the band of normal variation? |

Say how much of the gap each part explains, and with what confidence.

## Baselines and forecasts

- **Use a uniform measured series,** long enough to show the seasons.
- **Use only the current regime** when a change of regime happened, and widen the band to match.
- **Give a central forecast and a band,** and say how the band was set.
- **Separate the organic baseline,** what happens without action, from the incremental effect expected from an action.
