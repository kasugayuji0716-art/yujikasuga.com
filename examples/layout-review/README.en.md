# Reviewing a stargazing event sign-up button

[日本語](README.md)

A fictional review exercise with documentation and fixed JSON only. The files do not capture screenshots, edit code, run checks or contact external services. All measurements and outcomes are illustrative.

## Design question

Moving a sign-up button higher may help people find it, but it can obscure the price on smaller screens. Check the requested change and the information that must remain visible independently.

## Files

1. [request.json](request.json) specifies the new position, protected properties and viewport widths.
2. [result.json](result.json) shows a proposed change. It meets the desktop criteria but overlaps the price on mobile.
3. [cases.json](cases.json) illustrates how to handle different combinations of results.

## Keeping measurements from different revisions separate

Desktop and mobile results may arrive separately. Each viewport has its own JSON record. The proposed database is PostgreSQL because a unique constraint on review ID, revision and width prevents duplicate results from counting twice.

1. **Admin screen.** A reviewer records the proposed layout and the criteria. Changing either creates a new `revision` under the same `review_id`.
2. **Measurement tool.** For each width, the tool checks the specified revision and returns the review ID, revision, width, bottom edge of the button and top edge of the fee. The database keeps these records by revision.
3. **Review tool.** The tool calculates gaps from measurements matching the review ID and revision. It checks the order, label and destination in that same layout revision, then returns the status and any missing widths (`missing_widths_px`) to the admin screen.

In `mixed_revisions`, the 390 px result from revision 2 and the 1440 px result from revision 1 both meet the spacing requirement. Revision 2 is still `incomplete` because its desktop result is missing. When a case omits revision numbers, all measurements belong to the target revision.

## Review criteria

- Show the event date, sign-up button and fee in that order. Preserve the button label and destination.
- The gap from the button’s bottom edge to the top of the price is `gap_px`. This example requires at least 8 px. A negative value indicates overlap.
- Any failed condition means `revise`. If no condition fails but a required viewport is missing, mark the result `incomplete`.
- When all checks pass, the draft is `ready_for_review` by a person.

The 390 px example has a gap of −4 px. Reaching 8 px needs at least 12 px of additional space. Check both widths again after the change.
