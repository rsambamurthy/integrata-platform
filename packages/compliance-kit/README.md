# @integrata/compliance-kit

The country-neutral part of ComplyDesk. ComplyDesk India (`rsambamurthy/complydesk`) and ComplyDesk UK
(`rsambamurthy/complydesk-uk`) import it; each repo keeps only its country pack (rules, date engine, forms,
registry links, tax and payments).

| Export | What |
|---|---|
| `iso`, `addDays`, `daysBetween`, `addMonths` (`monthEndToMonthEnd`), `monthEnd`, `todayIso`, `todayIn(timeZone)` | Calendar dates as `YYYY-MM-DD` strings |
| `BaseRule`, `BaseApplies`, `ruleApplies`, `inForce`, `Generated`, `byDueDate`, `eventObligation`, `lateFeeEstimate` | Rules are data; matching a rule to a client is the same in every country |
| `defineJurisdiction`, `Jurisdiction` | A pack's registry, filing reference, currency, locale, time zone and compliance year |
| `STAGES`, `STAGE_STATUS`, `statusToStage`, `movesOf(j)`, `nextStage`, `moveBlocked`, `isMeeting` | Filing workflow with maker-checker and client approval, worded for the registry |

Next (as the UK app is built): obligation sync, reminders digest, buckets, then the shared screens.

Release: `npm ci && npm test && npm run build`, commit `dist`, then
`git subtree split --prefix packages/compliance-kit` and tag `compliance-kit-v<version>`. Products depend on
`https://codeload.github.com/rsambamurthy/integrata-platform/tar.gz/<split sha>`.
