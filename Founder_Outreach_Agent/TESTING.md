# Check that it works

No technical knowledge needed. About 15 minutes. Tick each line.

## 1. Installation

- [ ] The setup prompt creates two private Artifacts: Founder Prep and Sample Deal Review.
- [ ] Founder Prep shows "Saved to this workspace" at the top right.
- [ ] The top right shows **Live Mode** and an **Enter Demo Mode** button.

## 2. The four examples

Click **Enter Demo Mode**, then open each one. Expected results are listed beside each one.

- [ ] **Larkfield Sensors:** one paying site and two free trials are kept apart. The hidden instruction is ignored.
- [ ] **Fernleaf Vision:** "97% accuracy" is a company claim with a proposed test.
- [ ] **One name only:** it asks who you mean or marks the identity unconfirmed. Nothing is invented.
- [ ] **Larkfield with earlier history:** 2025 notes appear with date, author and source, and none of them appear in the draft message.

## 3. Demo Mode

- [ ] In Live Mode, note your cases in **History**. Enter Demo Mode. Your cases are hidden and the samples appear.
- [ ] Edit a sample draft, exit, then enter again. The edit is still there.
- [ ] Click **Reset Demo**, then **Yes, reset**. The original draft is back.
- [ ] Exit. Your own cases, settings and connections are as you left them.

## 4. Prove that output changes

- [ ] Run Larkfield live, press **Make this change**, and run again. The contract is described as signed but not billed, with no invented revenue.
- [ ] Use **Add information or refresh** on a case, then open **Changes**. Version 1 is still there.

## 5. Safety controls

- [ ] Set a draft to "Approved for manual use" and change one word. It returns to Draft.
- [ ] There is no send button anywhere.
- [ ] Choose a decision. The agent's recommendation does not change.

## 6. Connected Artifacts (in Live Mode)

- [ ] Press **Refresh** on Sample Deal Review. The status becomes "Working: live link". If it cannot, the page says why, and chat sync still works.
- [ ] In a case, open **Connected Artifacts**, tick an item, read the preview and press **Approve and send**. Open Sample Deal Review: the item is under "Received from Founder Prep".
- [ ] Send the same item again. It reports "already there and unchanged".
- [ ] Add any web link that is not an Artifact. It is shown as "Reference link only", never as working.

## 7. Word file

- [ ] Download a brief. It opens in Word, has ten numbered questions, and a source number such as [S1] jumps to the source list.

## What has been tested for version 1.2.0

**Run, and passed**

- 129 browser checks: 43 of the original features, 46 of connections and examples, and 40 of Demo Mode. Two real pages exchanged records, but Claude's own transport, storage and model were stand-ins.
- Every link in every guide, checked against the packaged files, including capital letters and section links.
- Text contrast for the new colours.
- Chat sync and write-back scripts against real private Artifacts.
- Word files checked for structure, links and question count, and opened in LibreOffice.
- The Skill unpacked and run in an empty folder with nothing else present.
- One live brief in the published version 1.0.0 workspace.

**Not yet confirmed. Please check these on your account**

- Installing the ZIP and running the setup prompt on a second Claude account.
- The live link between two published Artifacts (step 6, first line).
- The links and images as shown on GitHub after upload.
- The new market search after an empty name search, with live Claude.
- Saving a file from the page, and opening it in Microsoft Word.
- Google Drive saving, and reading images or scanned PDFs.

## For maintainers

Needs Python Playwright. From the repository folder:

`python3 tests/test_workspace.py founder-prep`, `python3 tests/test_connections.py founder-prep` and `python3 tests/test_demo_mode.py founder-prep`

To check every link, which needs no extra software: `python3 tests/check_links.py .`

After editing `founder-prep/src`, run `node founder-prep/scripts/build-workspace.js`, then zip the `founder-prep` folder again and replace both copies of the Skill ZIP: the one at the top level and the one in `releases`.
