# Troubleshooting

| What you see | What to do |
| --- | --- |
| Claude rejects the ZIP | Upload [Founder_Outreach_Agent_Skill.zip](Founder_Outreach_Agent_Skill.zip?raw=true), still zipped. The green Code button gives a different file. If your computer unzipped it, compress the `founder-prep` folder and use that |
| I cannot find where to upload | **Plugins** in the sidebar, then **Add**, then **Upload plugin** or **Upload skill**. If you see **Customize**: **Customize > Skills > + > Create skill > Upload a skill** |
| No upload option | On individual plans, turn on **Code execution and file creation** (or **Create and edit files**) in **Settings > Capabilities**. On Team or Enterprise, ask an owner. See [Plans and permissions](README.md#plans-and-permissions). Use a computer, not a phone |
| A link in this repository gives a 404 | The file was not uploaded with its folder. Tell the person who shared it |
| I left the demo and cannot get back | Click **Enter Demo Mode** at the top right. If there is no such button, your workspace is an earlier version: see [Update](README.md#update-from-an-earlier-version) |
| My cases have disappeared | Check the label at the top right. In Demo Mode your own cases are hidden. Click **Exit Demo Mode** |
| The demo examples look different | Someone edited them. Click **Reset Demo** |
| It will not switch modes | A brief is still being prepared. Wait or click **Stop** |
| Claude ignores "Prep this founder" | Check that **founder-prep** is on in **Plugins**, start a new chat, and say "Use the founder-prep skill" |
| Setup says it cannot create an Artifact | Use Claude on the web or desktop. Briefs still work in chat without a workspace |
| "Temporary session" at the top right | The page has no storage in this view. Open it in Claude while signed in. Until then, download the case ZIP to keep work |
| "Claude was not allowed to run from this page" | Reload the page, press Prepare brief again and allow it. Or use the chat request button |
| "Your Claude usage limit..." | Wait for your limit to reset. Finished work is safe |
| Brief is marked "Preliminary" | Web search found nothing usable or was unavailable. Add a company, city or link, or use the chat request |
| Brief is marked "Quick pass" | Normal in the workspace. It used search results without opening the pages. Use chat for full research |
| A file says "Not read" or "Partly read" | Scanned PDFs and pictures inside files are not read in the page. Attach the file in chat |
| Wrong person researched | Add the company name or a profile link and refresh |
| Download does nothing | Accept Claude's save prompt. Otherwise ask in chat: "Give me the Word brief for [company]" |
| Connection says "Needs setup" | Press Copy integration instruction, paste it in the chat where you built that Artifact, wait for it to finish, then press Refresh |
| Connection says it "does not yet allow this workspace" | Copy the integration instruction again. It now contains the right workspace ID. Send it once more |
| Connection says "Reference link only" | Check the link opens for you. For a Doc, Sheet or Drive file, use Copy chat sync request |
| A write is "Pending" | You approved it, but it waits for you to paste the copied request in chat |
| A known company was not found | Check the Artifact is ticked under "Check for earlier history in". Part-matches are listed under "Possible matches" for you to confirm |
| Nothing saves to Google Drive | Connect Google Drive in Claude, then ask in chat. Some connections can read but not upload; use the case ZIP then |

Menu names can change. These steps were checked on 23 December 2026 against Claude's [guide to using skills](https://support.claude.com/en/articles/12512180-use-skills-in-claude) and [guide to custom skills](https://claude.com/docs/skills/how-to).
