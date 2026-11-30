# Resource 6: Decide what the system may do

**Format:** 4 to 6 minute video + authority matrix  
**Learner output:** A permission boundary and approval rule

## Video script draft

The same model output can be low risk in one workflow and high risk in another. The difference is often what the system is allowed to do next.

I use three practical levels. First, draft or recommend. The system gives a person something to inspect. Second, take reversible actions. The system updates something that can be corrected and has a clear record. Third, take consequential external actions: send, approve, deny, move money, or communicate a decision that affects someone.

As the consequence rises, authority should narrow until the team has evidence and controls to widen it. That does not mean every action needs a person forever. It means the system earns each new permission through testing and operating experience.

For each action, name the identity that can invoke it, what data it can see, and what happens when the model is uncertain. Add a human approval step where consequences justify one. Make rollback real. “We can fix it later” is not rollback if the message has already gone out.

Sensitive data adds another question: where does it travel, which vendor receives it, how long is it retained, and who approved that path? The project team should not guess at legal or security requirements. Bring those owners in before live data reaches the system.

In your authority matrix, list the action, its consequence, whether it is reversible, the allowed permission, and the person who can override or stop it. This is a product decision, an architecture decision, and an operating decision at once.

## Exercise: Authority matrix

| Proposed action | Consequence if wrong | Reversible? | Allowed in first test | Approval or owner | Recovery path |
|---|---|---|---|---|---|
| Draft a response | | | | | |
| Update a record | | | | | |
| Send to a customer | | | | | |

- What is the highest authority the first test actually needs?
- Which permissions can be removed from the prototype?
- What data class is involved, and who must approve its use?
- What exact action should the system take when confidence or context is insufficient?

## Repo walkthrough

Use `guard.rails` as a prompt to discuss input and output boundaries. Use `lex.machine` as a prompt to discuss evidence and ownership. The exercise is a design aid, not a compliance determination.
