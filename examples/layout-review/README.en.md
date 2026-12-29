# Automated layout checker

[日本語](README.md)

The checker would flag layout problems that appear on only one screen size and show reviewers which widths still need checking.

![The checker compares both layouts against the brief and reports required fixes.](overview.en.png)

This fictional example uses fixed JSON values. There is no working tool or network activity.

| Step | What the checker uses or returns |
| --- | --- |
| [Input](request.json) | Requested change, original label and destination, screen widths and minimum gap. |
| [Checks](cases.json) | Element order, unchanged label and destination, and spacing at each width. |
| [Output](result.json) | Measurements, status, missing widths (`missing_widths_px`) and suggested fixes. |

## A stargazing event

Move the sign-up button directly below the date and above the fee. The gap (`gap_px`) from the bottom of the button to the top of the fee must be at least 8 px.

| Screen width | Gap | Result |
| --- | --- | --- |
| Mobile, 390 px | −4 px | 4 px overlap |
| Desktop, 1440 px | 16 px | Pass |

The result is `revise`. Add at least 12 px of space on mobile and recheck both widths.

## Revisions and decisions

Editing the proposal or criteria in the admin screen creates a new `revision` under the same `review_id`. The measurement tool returns both edge positions per width for that revision. A PostgreSQL unique constraint on review ID, revision and width prevents duplicates.

Only the matching proposal and measurements count. Any failure means `revise`. Otherwise a missing width means `incomplete`. All widths must pass for human review (`ready_for_review`).

If mobile passes on revision 2 but the only desktop result is from revision 1, revision 2 remains `incomplete`. Examples with no revision number use the target revision.
