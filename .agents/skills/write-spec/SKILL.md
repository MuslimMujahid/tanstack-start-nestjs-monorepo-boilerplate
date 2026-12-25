---
name: write-spec
description: Write the current conversation or an implementation plan into one or more numbered feature specs in specs/. Use when the user asks to write, save, split, or update a spec, or to turn a discussion, plan, or PRD requirement into specs.
---

# Write a spec

Turn what was discussed or planned into `specs/XXX_<feature_name_slug>.md`, using the template below. This skill only writes specs. Don't start implementing them unless the user asked for that too.

## 1. Gather the facts

- Use the source the user named, such as a plan file or a PRD section. Otherwise use this conversation.
- Read the requirements it touches in `docs/PRD.md`, `docs/DATA_MODEL.md`, and `docs/IMPLEMENTATION_PLAN.md`, if they exist, and the code it changes. Take field names, paths, and commands from the files, not from memory.
- Look through `specs/` for a spec that already covers the feature. Update that file instead of adding a second one.

## 2. Choose one spec or several

Write one spec per observable outcome that can be accepted on its own. Split when parts could ship separately or have different owners. Keep parts together when neither can be tested without the other, so don't split one feature into a backend spec and a frontend spec.

When there are several, number them in the order they should be built, and link the specs each one depends on under `Context`. Every part of the source belongs in a spec or under a spec's `Out of scope`. Tell the user about anything you left out.

## 3. Name the files

- `XXX` is the highest number in `specs/` plus one, padded to three digits. Start at `001`, and create the folder if it's missing.
- The slug is the feature name in lowercase with underscores: `specs/001_ticket_intake.md`.
- Never renumber a spec or reuse a number. Other specs link to them.

## 4. Fill in the template

- Keep every heading, in this order. If a section doesn't apply, say so in one line with the reason. Replace every `[placeholder]`, and add or remove table rows as needed.
- **Don't invent decisions.** If the source doesn't settle a behavior, add it to `Edge cases and open decisions` as an open question, with who decides and your recommendation. If nobody was named, write "Not named" as the owner. For a settled row, put the source in that column instead, such as "Settled in OUT-01".
- Give an undecided behavior no acceptance test yet; note in its row that one is needed once it's decided. For a technical detail the source leaves out, such as an endpoint path or field name, choose one that fits the code and mark it as proposed.
- Set `Status: Draft`. Write `Approved` only when the user has approved this spec; agreeing with a plan in general isn't enough.
- Keep the PRD's Confirmed, Proposed, and Open labels. A Proposed rule stays proposed in the spec.
- If the user decided something that differs from the PRD or data model, follow the user, and say in the spec which statement it replaces. Don't edit those documents here; tell the user they need updating.
- If the feature needs something that has no code or spec yet, name it under `Context` as a missing prerequisite. Don't write a spec for it unless asked.
- Link to the PRD and data model by section or ID, such as `[PAY-01](../docs/PRD.md)`, and write down only what this feature adds or needs for its acceptance tests.
- Make each acceptance test one action with an exact result, such as "the total shows Rp54,000", not "the total is correct". Cover success, failure, and recovery, and give every invariant at least one test.
- In the `Verification` column, name an existing test, or mark a new one as planned with its intended path. Under `Evidence for review`, record every ID as "Not run" until someone runs it.
- Test IDs start at `A1` in each spec.

## 5. Check and report

Reread each spec as someone who hasn't seen the conversation: they should be able to build and test the feature from it and its links. Then run `bunx prettier --write` on the files you wrote, and check that their links resolve.

Tell the user which files you wrote, which open questions need an answer before work starts, and any missing prerequisites.

## Template

```markdown
# [Feature name]

Status: Draft or approved  
Owner: [Who decides unresolved behavior?]  
Context: [Issue, useful paths, or related feature spec]

## Goal and scope

- User and job: [Who needs to do what?]
- Observable outcome: [What can the user now see or do?]
- In scope: [The smallest change that delivers the outcome.]
- Out of scope: [A plausible adjacent change we are deferring.]

## Data model

| Field or state          | Type and allowed values | Default, owner, and lifetime                            |
| ----------------------- | ----------------------- | ------------------------------------------------------- |
| [New or affected field] | [Type and valid range]  | [Initial value, writer, where it lives, when it resets] |

Describe what happens to existing records if a field is absent. If storage is unaffected, say which data stays the same.

## Invariants

- [Write a rule that must hold before and after every supported operation.]
- [Name something this feature must preserve, such as an existing edit, permission, or record ordering.]

## Edge cases and open decisions

| Starting condition or event                      | Expected behavior                     | Decision owner if unresolved |
| ------------------------------------------------ | ------------------------------------- | ---------------------------- |
| [Missing data, duplicate action, or empty state] | [Visible result and any state change] | [Name or role]               |

Write open questions explicitly. Resolve questions that change the acceptance criteria before implementing those criteria.

## Acceptance tests

| ID  | Given                       | When         | Then                                                 | Verification                                   |
| --- | --------------------------- | ------------ | ---------------------------------------------------- | ---------------------------------------------- |
| A1  | [Fixture or starting state] | [One action] | [Exact visible outcome or state]                     | [Test name, file and command, or manual steps] |
| A2  | [Boundary case]             | [One action] | [Expected outcome and existing behavior to preserve] | [Test name, file and command, or manual steps] |

## Verification and changes

- Repository instructions and test runner: [Paths or commands.]
- Evidence for review: [Record pass, fail, or not run for each ID and give the reason for any gap.]
- When expected behavior changes, update the affected criterion and its check in the same review.

## Further notes

Any further notes about the feature.
```
