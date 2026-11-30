# Resource 5: Model, Action, Orchestration

**Format:** 4 to 6 minute video + system map  
**Learner output:** A MAO map for the chosen workflow

## Video script draft

Model, Action, Orchestration is a way to make an AI system discussable. It stops the conversation from collapsing into “which model should we use?”

The **Model** layer is the reasoning capability. It may be a language model, a classifier, a rules engine, or a combination. Choose it for the task and test it on examples that resemble real work.

The **Action** layer is what the system is allowed to do with the output. Can it draft text? Recommend a route? Change a record? Send a message? The action boundary is where a confident answer can become a real world consequence.

The **Orchestration** layer coordinates the full workflow. It moves data between steps, calls tools, maintains state, routes exceptions, retries or stops, and records what happened. If a tool call fails, who finds out? If a user corrects the result, where does that correction go?

Take your workflow and map the path: input, model or method, action, tool handoff, human check, and recovery. A single model can sit inside a much larger system. Most of the important operating decisions are around it.

The Workbench has one box for each layer, and the brief prints them together. The deeper map is in your exercise. Use one box per step. Draw a boundary where a human must approve an action or resolve uncertainty.

Then ask: if we replaced the model tomorrow, what else would have to change? If the answer is “everything,” the system may be too tightly coupled to a vendor or prompt. Make that dependency visible before it becomes expensive to change.

## Exercise: MAO map

| Step | Input or state | Model or method | Action allowed | Tool or handoff | Human owner | Failure recovery |
|---|---|---|---|---|---|---|
| 1 | | | | | | |
| 2 | | | | | | |
| 3 | | | | | | |

- Which step has the weakest evidence?
- Which tool can change external state?
- Where should a person approve or correct the result?
- What must be logged so the workflow can be reconstructed?

## Repo walkthrough

Show `mao-framework` as the architecture reference. Explain the map at a product level; do not imply the Workbench imports or executes that repository.
