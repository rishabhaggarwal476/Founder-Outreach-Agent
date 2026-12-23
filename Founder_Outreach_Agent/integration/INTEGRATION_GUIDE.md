# Connect your other Artifacts

Most people never need this page. The workspace gives you the right message to copy.

1. In Founder Prep, make sure you are in **Live Mode**. Demo Mode uses sample records only. Open **Connected Artifacts** and press **Add Artifact**.
2. Paste the link and choose Read only, Write only or Two-way.
3. If the status is **Working: live link**, you are done.
4. If it is **Needs setup**, press **Copy integration instruction**. Paste it in the chat where you built that Artifact. When Claude says it is ready, press **Refresh**.
5. For Docs, Sheets, Slides, Drive files or anything that is not your own web page, press **Copy chat sync request** and paste it in any chat.

## What it does and does not do

- An Artifact can only be read live if its own page answers. The integration instruction adds that ability without changing its data or design.
- Only your workspace gets an answer, because the instruction includes your workspace's ID.
- Received items go to a separate list, so your existing records are never touched. If someone edits a received item, later sends are added beside it.
- Chat sync copies what is there at that moment. It does not update by itself unless you ask Claude to schedule it.
- Phones and some views cannot open a live link. They use the last saved copy.

## Files here

- [founder-prep-link.js](founder-prep-link.js): the code the instruction adds.
- [sample-deal-review.html](sample-deal-review.html): a small working example that uses it.
- [sample-records.json](sample-records.json): the shape of a record.

Back to the [README](../README.md).
