# Sample: AI Architecture Readout

> This is a sample of the written deliverable for the $500 AI Architecture Readout. It is built on the synthetic support triage walkthrough in [support-triage.md](support-triage.md). Every number is fictional. It is not a customer result, a forecast, or a reference claim.

**Workflow reviewed:** AI assisted triage of inbound support tickets. The system classifies the issue, drafts a reply for a specialist to review, and recommends whether to escalate. It cannot send a reply or change an account.

**Decision the client needs to make:** whether to move from the demo to a bounded pilot, and on which route.

**Artifacts reviewed:** one workflow diagram, one design note, and the Decision Atlas record the client downloaded.

## The short read

The workflow is a sound candidate for a pilot, because the model only drafts and a person decides. It is not ready for one yet. Nobody has scored a single real ticket, so the 93% success figure is an opinion, and the escalation path has no named owner. Fix those two things before spending the setup budget.

## Model, Action, Orchestration map

| Layer | What the design does today | What worries me | What to settle |
|---|---|---|---|
| Model | One general model classifies the ticket and drafts the reply. | The same call does three jobs, so a bad classification quietly shapes the draft. | Separate classification from drafting so each can be scored on its own. |
| Action | Software routes the ticket and shows the draft. The specialist sends. | Routing rules were written for the old queue. Drafts that cite account data have no source check. | Write down which fields the draft may quote, and show the source next to each. |
| Orchestration | A specialist reviews every draft. | Review is the whole safety plan, and nothing measures whether reviewers approve drafts without reading them. | Track the edit rate and the override rate. Treat a falling edit rate as a warning, not a win. |

## The five questions that matter most

1. **What counts as a correct triage?** The current 92% bar has no written definition. Agree on one in a paragraph before any scoring.
2. **Who owns escalation?** The design says the model recommends escalation. No person is named who is accountable when it misses one.
3. **What happens to ambiguous tickets?** The demo used clean examples. Real queues contain mixed and unclear tickets, and the design does not say where those go.
4. **What does a wrong answer cost?** A wrong category wastes minutes. A confident wrong reply about billing or account access can cost a customer. Rank the ticket types by that cost and pilot the cheap ones first.
5. **When do you stop?** There is no stop condition. A pilot without one tends to continue by default.

## What the evidence shows and what it does not

| Claim in the design note | Evidence supplied | Status |
|---|---|---|
| Triage success is 93% | An estimate entered by the team | Not measured |
| 4,800 tickets a month, 7 minutes each | Team figures | Plausible, not checked against the queue |
| Drafts save specialist time | None | Unknown until a reviewer timed real drafts |
| The build route fits the $18,000 setup budget | A setup estimate | Depends on the evaluation work, which is not in the estimate |

## Recommended next gate

**Gate: score 120 real tickets before any rollout decision.**

- Build the set from the real queue, including ambiguous and escalation cases, and include the ticket types that cost the most when wrong.
- Have the support quality owner score each result against the written definition from question 1.
- Pass condition, to be agreed before scoring: measured success at or above 92%, no missed escalations in the high cost ticket types, and a named escalation owner.
- If the set fails, revise the route or stop. Do not lower the bar to fit the result.

Then pilot the build route on the low cost ticket types only, with a reversible switch and a review of edit and override rates after two weeks.

## What this readout does not do

It does not certify the system as safe or production ready. It does not review code, vendor contracts, or legal and privacy terms. It reviews one workflow and the three artifacts supplied, and it says where the evidence is missing.
