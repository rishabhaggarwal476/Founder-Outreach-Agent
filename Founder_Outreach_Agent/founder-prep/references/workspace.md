# Saving a case to the workspace

The workspace is the person's own "Founder Prep" artifact. Find it by title among their artifacts. If there are several, use the most recent one they own and say which.

Storage paths: `settings/main`, `cases/<id>` (one entry per case), `runs/<id>-vNN` (one full record per version), `links/<id>` (connections), `linked/<link id>--<record id>` (copied records), `sent/<case id>--<link id>--<kind>` (approved sends) `demos/<id>` (extra examples) and `demospace/…` (changes made in Demo Mode, managed by the page alone).

1. Read `cases/<id>` first. If it exists, save its data to a file and pass it as `--index`.
2. `node ${CLAUDE_SKILL_DIR}/scripts/workspace-records.js out/ [--index existing.json] case.json` prints each storage path with its file.
3. Write each file to its path with the artifact database tool. For an entry that exists, pass its current version. Write `runs/` before `cases/`. Never overwrite an existing run; raise the version instead.
4. Read `cases/<id>` back, then tell the person it is in History.

Before a refresh, load the latest run from here, because the person may have edited wording, notes or their decision in the page. If the database cannot be reached, attach the `.case.json` file and point to "Reopen a saved case record" in History.

## Extra demos

Demo Mode shows four built-in invented examples plus anything in `demos/`. Reset Demo restores all of them from these originals. When the person attaches demo JSON files and asks to load them, check that each has `id`, `title`, `text`, `expect` and `finished`, write each to `demos/<id>`, and read the list back. Ask the person to reload the page. These stay in that person's workspace. Never copy them into a shared file.
