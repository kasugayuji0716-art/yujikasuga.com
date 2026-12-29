# Planning a page for a secondhand book fair

[日本語](README.md)

A fictional design exercise. These files contain documentation and fixed JSON examples only. They do not call an AI service, generate pages, take bookings or publish anything.

## Design question

“Help visitors plan their trip” leaves the acceptance criteria unclear. Start with three questions about the event. When is it, where is it and how much does it cost? Every answer should have a source. Avoid guessing how the organizers will handle rain.

## Files

1. [request.json](request.json) separates a free-text request from confirmed facts. An unknown value is `null`.
2. [result.json](result.json) shows a proposed page outline. Each block lists the keys in `facts` that support its content.
3. [cases.json](cases.json) gives examples for manual review. Each case replaces specific facts and records the expected outcome.

## Keeping approvals tied to the brief

The organizer and reviewer work independently. JSON makes it easy to compare the inputs and outputs. The proposed database is PostgreSQL because foreign keys can tie each draft to its source and a transaction can check the revision and record approval together.

1. **Admin screen.** Each save adds a revision to the database. The pair `brief_id` and `revision` identifies the input. Earlier revisions remain available.
2. **Outline tool.** The tool reads only the requested revision and returns headings, sources and questions. The database stores each draft under a `draft_id` alongside the brief ID and revision.
3. **Review screen.** A reviewer compares the draft with its sources. At approval time, the database checks the current revision again. Only a matching draft marked `ready_for_review` can receive approval.

Suppose the organizer changes admission from free to 300 yen during review. That creates revision 2. The screen marks `draft-01` from revision 1 as `outdated` and blocks approval. The reviewer needs a new draft based on revision 2.

## Review criteria

- A missing date, venue or fee gives the draft the status `needs_information`. Ask the organizer for the missing facts.
- A fee of zero means free admission. An unknown fee must never be advertised as free.
- A rain policy is optional. If undecided, leave it out of the public text and ask about it separately.
- With all required facts present, the draft is `ready_for_review`. A person still checks its accuracy.

The sample text is in Japanese. For instance, the free admission statement in the result is supported by the value of `admission_yen` in the request.
