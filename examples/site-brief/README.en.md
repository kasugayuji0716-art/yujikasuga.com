# AI page planner

[日本語](README.md)

The planner would turn an event brief into a page outline so reviewers could trace each statement to its source and spot missing details.

![A brief and facts become an AI outline, draft and open questions.](overview.en.png)

This fictional example uses fixed JSON values. There is no working tool or network activity.

| Step | What the planner uses or returns |
| --- | --- |
| [Input](request.json) | The organizer’s brief and confirmed facts. Unknown values are `null`. |
| [Decision](cases.json) | If the date, hours, venue and fee are known, return `ready_for_review`. Otherwise return `needs_information`. |
| [Output](result.json) | Headings, copy, references to `facts` in each section’s `sources`, and questions for the organizer. |

## A secondhand book fair

A fee of zero appears as “Free admission.” If the fee is unknown, ask the organizer. An undecided rain policy can stay on the question list and out of the draft without delaying review.

## Preventing approval of old drafts

Each save in the organizer’s admin screen adds a `revision` under the same `brief_id`. The planner reads only the requested revision. A PostgreSQL foreign key ties each draft (`draft_id`) to that revision.

The reviewer checks the sources. One transaction verifies the latest revision and records approval only for a matching draft marked `ready_for_review`. If revision 2 raises admission to 300 yen, `draft-01` from revision 1 becomes `outdated`. The reviewer needs a new draft.
