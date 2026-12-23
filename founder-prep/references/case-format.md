# Case record

Copy the shape of `assets/example/example.case.json`. `founder-prep.js check case.json` explains anything missing.

- `schema` is 1. `id` stays the same for every version of a case.
- `company` appears in the brief. `shortName` is optional and used in the file name.
- `meta`: `date` (YYYY-MM-DD), `version`, `stage`, `location`, `ask`, optional `banner`, and `runMode`: `full` (every web source opened), `mixed` (some read as extracts), `quick` (made inside the workspace), `preliminary` (research incomplete).
- `recommendation.view`: Take call, Research further or Pass. `decision` belongs to the investor.
- `priorityTopics[].q` is the question's position, 1 to 10, and must be a priority question.
- `sections[].blocks[]` holds one of `p`, `bullets`, `table` {head, rows, optional widths} or `implication`.
- Text may use `**bold**` and source marks such as `[S1]` or `[S1, S4]`. Drafts may not.
- `claims[].source` is a source ID, several separated by commas, or `none`.
- `sources[]` needs `url` or `file`, plus `date` and `read`. Drop sources you do not use.
- `linked[]` lists records used from connected Artifacts: the record fields plus `src` (its source ID), `linkId`, `linkName` and `match`. `linkedPossible[]` holds uncertain matches that were left out. `linkedChecked[]` is `{name, result}` for each one consulted.
- `drive.items[]` is `{name, status: Saved | Pending | Failed, url}`. Add it only after checking.
