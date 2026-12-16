# Specifications approved: your four points are applied (revision 3)

Thank you. Recorded as D-107. Changes, all in the [project](../03-engineering/v2/project-specification.md), [feature](../03-engineering/v2/feature-design-v2.md) and [task](../03-engineering/v2/task-specifications-v2.md) specifications:

1. **Photos.** Every photo gets a new unique file name and is written *before* the database commit, so a new file never replaces an old one. The old file is deleted only after the commit. A failure before the commit leaves the old photo intact; a stop between file and commit leaves the old photo valid and an unused file; a failure after the commit needs no move. A recovery sweep (at start-up and nightly) removes unused files older than one hour and reports, but never deletes, rows whose file is missing.
2. **Categories.** The duplicate check is a read-only report. If any pair of names collides under the new rules, the migration stops without changing anything and the pairs are shown for a person to correct. Nothing is renamed automatically.
3. **Boundary.** Simplified: one suitable public source with its licence recorded, a validity check, and an automated representative set of about 40 points (cities, near-border inside and outside, coast and island, open sea, swapped coordinates). The 2,000-point study is dropped.
4. **Method.** The project rules no longer say that each task is approved: a task gets an AI review in its brief; the approval log holds only your decisions. Task states and the approval log are updated.

Correction to our earlier publication: two paragraphs of the project specification (the duplicate-safe saving rule and the photo rule in section 7) were missing from the version we published with the previous note. They are in now, together with the points above.

**Next:** your reply says implementation can start after the human engineering review is recorded. That review (by the project submitter) is still pending, and we are holding code until it is recorded. Visual review of the screens is also pending and will be recorded separately.
