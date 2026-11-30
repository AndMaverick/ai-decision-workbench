# AI Decision Workbench

## Before you approve the model, make the decision it has to earn.

A polished demo can hide an expensive operating problem.

The AI Decision Workbench helps product leaders, founders, and operators decide whether to **build, buy, redesign the workflow, or stop**. It puts the business case, system design, evaluation evidence, and accountable owner in one decision brief.

This is for the moment before a team commits budget, signs a vendor contract, or puts an unproven system in front of users.

## What you leave with

- A clear description of the workflow and the business result it must improve
- A comparable view of the current process, an AI build, an AI purchase, and workflow redesign
- Monthly operating estimates and first year costs, including setup
- A Model, Action, Orchestration map of how the proposed system works
- A quality threshold, evaluation requirement, and written stop condition
- Named business and operating owners
- A downloadable decision brief and a machine readable record of its assumptions

The result is not an AI recommendation generated from a vague prompt. It is a decision record built from explicit assumptions that your team can inspect, challenge, and revise.

## How it works

### 1. Describe the work

Name the user, the task, the current process, and the outcome the business already cares about.

### 2. Compare the routes

Estimate the operating and setup costs of building, buying, redesigning the work, and keeping the current process. The Workbench uses the same workload and time horizon for each route.

### 3. Map the system

Use **Model, Action, Orchestration** to make the important design decisions visible:

- **Model:** What performs the reasoning, and how will its quality be evaluated?
- **Action:** What may the system do with its output?
- **Orchestration:** How are tools, handoffs, exceptions, and recovery coordinated?

### 4. Set the evidence gate

Define the success threshold, evaluation set, human owner, and stop condition before expanding the system’s authority.

The Workbench keeps the decision at **evidence required** when a route lacks the quality evidence, budget, ownership, or operating controls entered by the user. Passing the gate makes a route a pilot candidate. It does not approve production deployment.

## The decision logic is inspectable

The Workbench calculates the current monthly labor baseline from the entered task volume, minutes per task, and loaded labor cost.

It compares each proposed route using the user’s monthly operating estimate and one time setup estimate. First year cost is monthly operating cost multiplied by twelve, plus setup.

A route qualifies for consideration only when its entered success estimate meets the stated quality threshold and its setup fits the stated budget. If those conditions are not met, the brief shows the gap and the next evidence to collect.

The tool does not invent vendor prices, verify performance claims, or treat a favorable estimate as a measured result.

## A synthetic example

The included support triage scenario uses fictional inputs to show the decision process. Its estimates make an AI build look financially attractive, but the Workbench still blocks rollout because the evaluation cases have not been completed.

That is the point: a spreadsheet estimate does not become proof because the demo worked.

Replace every synthetic input with evidence approved for your organization before using the brief for a real decision.

The full walkthrough, with the arithmetic, is in `examples/support-triage.md`.

## Built for scrutiny, not theater

Andrew Quillen worked on product and content strategy at OpenAI during the GPT-2 and GPT-3 years and served as a hiring manager. At Spotify, he led AI Product Experience. At Coinbase, he advised on AI strategy. He founded AndMaverick to build practical AI decision and operating systems.

The Workbench reflects the same concerns found in AndMaverick’s public technical work: architecture, evaluation, model economics, governance, and data flow. It is a standalone demonstration and does not import or execute those separate repositories.

## Run it

Open `index.html` in a current browser.

No account, API key, model call, package installation, or server is required. Calculations run in the browser. Your entries stay on your device unless you choose to export them.

## Check the arithmetic

The calculations live in one clearly marked block inside `index.html`, and the tests load that same block. Run them with Node 18 or newer:

```bash
node --test
```

They cover the labor baseline, first year cost, the exact boundaries of the quality threshold and the setup budget, the synthetic scenario, and the rule that a favorable estimate alone never reaches pilot candidate. They also check that exported briefs escape what a user types.

## The course

The Workbench is the lab for a two module course plan, **AI Product Decision Lab: From Use Case to Controlled Pilot**. Eight lessons walk one real workflow from a vague proposal to a decision ready pilot plan. Each has a script, an exercise, and a printable worksheet. Start with [`leland-plus/COURSE_BRIEF.md`](leland-plus/COURSE_BRIEF.md), then `leland-plus/module-1/`. The complete workbook is `leland-plus/AI_Product_Decision_Lab_Workbook.pdf`.

## Commission an expert readout

The tool organizes the decision. Andrew can review the specific system, assumptions, and evidence with your team.

- **AI Architecture Readout, $500:** one workflow, a concise Model, Action, Orchestration readout, and the next design gate
- **Build or Buy Decision Brief, $1,000:** a written comparison of the options, their assumptions, and a bounded pilot recommendation
- **AI Evaluation and Release Gate, $2,000:** review of one workflow, an evaluation plan, failure cases, ownership, and release criteria
- **Monthly AI Operating Counsel, $3,500:** eight hours over 30 days for linked product, architecture, evaluation, governance, and economics decisions

Async review, preparation, written work, and any live session are included within the purchased time. Each offer has a defined scope. Monthly counsel is a one time purchase; clients rebook when they want another month.

Each offer's scope, inputs, and boundary are written out in [`OFFERS.md`](OFFERS.md).

## Scope and limits

This tool helps teams organize a decision. It does not conduct a security review, certify compliance, test source code, validate vendor claims, or authorize deployment. Review privacy, security, legal, and operational requirements with the owners responsible for them.

**Make the decision before the spend.**