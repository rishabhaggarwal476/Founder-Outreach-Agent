# Google Drive

Drive is preferred for lasting copies and never required.

1. Look for a connected Google Drive tool in this session. If there is none, say Drive is not connected, attach the case ZIP (`founder-prep.js bundle case.json out/`) and explain the one manual step: upload that ZIP to the private folder, or connect Google Drive in Claude's plugin and connector settings and ask again.
2. Use only the private folder the person chose. Never change sharing.
3. Layout: `<chosen folder>/<Company> - <Founder>/<YYYY-MM-DD vNN>/`. Search for each folder before creating it, so a retry does not make a second one. Search for each file by name before uploading.
4. Save the Word brief, the claims and sources files, the `.case.json` record and supplied originals where allowed. If an original is already in Drive, store its link instead of a copy.
5. Read each item back or keep the link the tool returned. Report **Saved**, **Pending** or **Failed** per item. Then add `drive.items` to the workspace run record.
6. Some connections can read but not upload. If so, use Claude's own Save to Google Drive option on the file where it appears, and the ZIP for the rest.

A Google Sheet index is unnecessary: the workspace History already finds cases. Notion is off unless the person asks for it.
