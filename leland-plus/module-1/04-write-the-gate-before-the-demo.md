# Resource 4: Write the gate before the demo

**Format:** 4 to 6 minute video + decision gate template  
**Learner output:** A success threshold and stop condition

## Video script draft

A demo answers one question: can something happen once? A decision gate asks whether the system is useful often enough, safe enough, and affordable enough to put into real work.

Write the threshold before you look at the result. Decide what counts as a successful task. That might mean a correct draft, a useful classification, or a handoff that reaches the right person. Fluency is not task success.

Then define the test set. Include normal examples, incomplete inputs, ambiguous cases, and cases where the wrong action would matter. Make the evaluation representative of the workflow, not just the examples that make the model look good.

The stop condition should also be clear before the test. For example: pause if the system falls below the agreed success rate, if a high impact exception escapes review, or if the cost per completed task is above the current route. Choose measures the owner can observe.

There are three possible outcomes: proceed to a bounded pilot, revise the design and test again, or stop. Stopping is a valid result. It means the test protected time and money from a weak bet.

In the Workbench, the gate stays closed if evaluation cases are below the target, no one owns review, or you have not written the stop condition. This is intentional. The point is to make unresolved decisions visible before a launch date turns a guess into an operating fact.

## Exercise: Precommitment card

- **Task success means:**
- **Minimum acceptable success rate:**
- **Evaluation cases needed:**
- **Normal cases to include:**
- **Hard cases to include:**
- **Stop condition:**
- **Who can halt the test:**
- **Decision date:**
- **If the test passes, next scope:**
- **If it misses, revise or stop:**

## On screen

Show how the Workbench represents missing test cases and keeps the status at “Evidence required.” Do not use a made up model score as proof.
