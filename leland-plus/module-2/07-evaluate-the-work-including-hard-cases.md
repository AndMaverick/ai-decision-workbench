# Resource 7: Evaluate the work, including the hard cases

**Format:** 4 to 6 minute walkthrough + evaluation sheet  
**Learner output:** A small, reviewable evaluation plan

## Video script draft

An evaluation should answer the question the business actually cares about. “Does the response look good?” is not enough if the system is supposed to route cases correctly or reduce time without creating more rework.

Start with the unit of work and the success condition. For a support reply, does the response address the question, use approved information, and send the case to a person when it should? For a product research task, are the findings supported by the source material and useful to the decision owner?

Build a set of examples. Include representative work, not just easy cases. Include missing context, ambiguous requests, unusual language, edge cases, and examples where the right behavior is to refuse or ask a person. A small set can reveal obvious failure modes; the team should not pretend it proves performance across every future case.

Decide how each case will be scored. Some results can be checked with rules. Others need a qualified reviewer and a rubric. Record the result, the reason for failure, the prompt or model version, and the relevant tool behavior so a change can be compared later.

Then rerun the set when the model, prompt, retrieval source, or workflow changes. If the quality moves, the team sees it before rollout. That is the purpose of a regression gate: protect behavior we already chose to rely on.

The public `eval.forge` repository is one example of tooling built around suites, scorers, runs, and regression gates. In this course, we use the concept without asking you to adopt a particular library. The value is the habit: define cases, score the work, record failures, and make a decision from evidence.

## Exercise: Evaluation plan

| Case ID | Input shape | Expected behavior | Scoring rule | Reviewer | Result / failure type |
|---|---|---|---|---|---|
| Typical | | | | | |
| Missing context | | | | | |
| Ambiguous | | | | | |
| High consequence | | | | | |
| Human handoff required | | | | | |

- Minimum passing result:
- Which failures require an immediate stop?
- What changed since the last run?
- Who signs off on the test set and the result?

## On screen

Walk through the idea of a regression suite without fabricating an evaluation score. Keep sample cases synthetic or approved for teaching.
