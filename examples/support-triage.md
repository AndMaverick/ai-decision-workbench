# Synthetic walkthrough: support ticket triage

> Every number below is fictional and exists to demonstrate the decision method. It is not a customer result, forecast, or reference claim.

## The proposed change

A customer operations team wants AI to help support specialists triage incoming tickets. The first test is limited to classifying the issue, drafting a response for review, and recommending escalation. The system cannot send a reply or change an account.

## Starting assumptions

| Assumption | Synthetic value |
|---|---:|
| Tickets per month | 4,800 |
| Current minutes per ticket | 7 |
| Loaded labor cost per hour | $34 |
| Current estimated monthly labor cost | $19,040 |
| Current task success entered by user | 91% |
| Minimum acceptable task success | 92% |
| Evaluation cases required | 120 |
| Evaluation cases completed | 0 |

## Route estimates entered

| Route | Monthly operating estimate | One time setup estimate | Entered success estimate |
|---|---:|---:|---:|
| Build AI | $10,400 | $18,000 | 93% |
| Buy AI | $13,200 | $6,000 | 89% |
| Redesign work | $14,800 | $3,500 | 96% |

The available setup budget is $18,000. These values are deliberately made up for the walkthrough. Replace every assumption before using the Workbench for a real decision.

## What the Workbench says

The build route is the lowest first year cost among the routes whose entered quality estimate clears 92% and whose setup fits the budget. It estimates a $19,040 current monthly baseline against $10,400 for the build route, or an $8,640 monthly difference before setup. First year cost for build is $142,800 versus $228,480 for the current process.

**The decision is still blocked.** No evaluation cases have been completed, so the tool does not recommend rollout. The next step is not to trust the entered 93%. It is to build the 120 case set, include ambiguous and escalation cases, and have the support quality owner score the outcomes. If the measured quality or operating assumptions fail, revise the path or stop.

## Why this is a useful demo

The recommendation is conditional and reviewable. It shows the economic hypothesis, the evidence gap, and what must happen next. It does not present a synthetic model score as a measured result or describe a simulated saving as a client outcome.
