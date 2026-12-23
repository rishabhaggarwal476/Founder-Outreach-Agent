# Founder Outreach Agent

Prepares an investor for a first call with a founder, inside Claude. Give it a name, link, deck, transcript or notes. You get:

- a view, the biggest open issue and what would change it
- an outreach draft to edit and send yourself
- exactly ten tailored questions, ranked red flags and a technical assessment
- a Word brief with linked sources
- earlier notes and decisions from your other Artifacts, if you connect them

It never contacts anyone.

![Demo Mode with four ready examples](images/demo-mode.png)

## Install

You need a Claude account and about five minutes. No technical knowledge. Use a computer, not a phone.

### Step 1. Download one file

**[Download Founder_Outreach_Agent_Skill.zip](Founder_Outreach_Agent_Skill.zip?raw=true)**

- **Do not unzip it.** Claude needs the ZIP itself.
- **Do not use GitHub's green Code button.** That downloads the whole repository, which Claude will not accept.
- If your Mac unzips it by itself, right-click the `founder-prep` folder and choose **Compress**. Use the new ZIP.

### Step 2. Turn on file creation in Claude

In Claude, open **Settings > Capabilities** and turn on **Code execution and file creation**. In newer layouts it is called **Create and edit files**.

### Step 3. Add the Skill

1. Click **Plugins** in Claude's sidebar, or go to [claude.ai/plugins](https://claude.ai/plugins).
2. Click **Add**.
3. Click **Upload plugin**. Some accounts show **Upload skill** instead. Both work.
4. Choose `Founder_Outreach_Agent_Skill.zip`.

It now appears under **Your plugins** as **founder-prep**.

> **Sidebar says Customize instead of Plugins?** Go to **Customize > Skills**, click **+**, then **Create skill**, then **Upload a skill**.

### Step 4. Check it is on

Open **founder-prep** in your list. If you see a switch that is off, or an **Enable** option in its three-dot menu, turn it on.

### Step 5. Create your workspace

Start a **new chat** and paste this:

```text
Set up Founder Prep for me using the founder-prep skill. Create my own private workspace from the page supplied in the skill, exactly as it is. Also create the Sample Deal Review Artifact and connect it. Ask me once for my optional settings, and let me skip them. Check that everything saved, tell me about any permission I need to give, then show me how to run my first brief.
```

Claude creates a private Artifact called **Founder Prep** and shows a card for it. Click the card to open it. You do this once.

### Step 6. Look around safely

Click **Enter Demo Mode** at the top right. Then follow the [Quick Start](QUICK_START.md).

## Plans and permissions

| Your plan | What you need |
| --- | --- |
| Free, Pro, Max, Ultra | Step 2 above. Free works, but live runs may reach its usage limit quickly |
| Team | Usually on already. If upload is missing, ask an owner |
| Enterprise | An owner must allow it first |

**For Team and Enterprise owners:** in **Organization settings > Plugins & skills > Policy** (newer layouts call the section **Library**), turn on **Cloud code execution and file creation** and **Skills**. Members also need permission to add their own plugins.

The first time you click **Prepare brief**, Claude asks to run from the page. Allow it. Google Drive is optional; connect it yourself if you want cases saved there. Nobody else's permissions, settings or cases come with this download.

## Demo Mode and Live Mode

The top right of the workspace always shows which mode you are in.

- **Demo Mode** has a lime banner and invented examples. Edit, run and download anything.
- **Reset Demo** restores every example.
- **Live Mode** holds your real cases. Nothing you do in Demo Mode can change them.

## Two ways to run a brief

| | In chat | In the workspace |
| --- | --- | --- |
| Start it | `Prep this founder: [name], [company website]` | Click **Prepare brief** |
| Research | Opens sources and reads files in full | Web search results only, marked "Quick pass" |
| Best for | The brief you take into the call | A fast first look, editing, history |

![A finished call brief](images/call-brief.png)

## Connect your other Artifacts

In Live Mode, open **Connected Artifacts**, click **Add Artifact** and paste a link. The status is honest about what works:

- **Working: live link**: the other Artifact answers directly.
- **Working: synced through chat**: Claude copied its records. Use this for Docs, Sheets, Slides and Drive files.
- **Needs setup**: click **Copy integration instruction** and paste it in the chat where you built that Artifact.
- **Reference link only**: nothing is exchanged.

More in the [integration guide](integration/INTEGRATION_GUIDE.md).

## Update from an earlier version

1. Download the new ZIP from Step 1.
2. In **Plugins**, open **founder-prep**, click the three-dot menu and choose **Upload new version**. If you do not see it, remove the old one and repeat Step 3.
3. In a new chat, paste: `Update my Founder Prep workspace to the version in the skill. Keep my cases, settings and connections.`

## Everything in this repository

| Open this | To |
| --- | --- |
| [Quick Start](QUICK_START.md) | Learn it in five minutes |
| [Setup prompt](SETUP_PROMPT.md) | Copy the one-time prompt |
| [Testing guide](TESTING.md) | Check it works, and see what has been tested |
| [Troubleshooting](TROUBLESHOOTING.md) | Fix a problem |
| [Design note](DESIGN_NOTE.pdf) | Read one page on how it works, limits, cost and time saved |
| [Version history](CHANGELOG.md) | See what changed |
| [Integration guide](integration/INTEGRATION_GUIDE.md) | Connect other Artifacts |
| [Call brief template](templates/Call_Brief_Template.docx?raw=true) and [comparison template](templates/Version_Comparison_Template.docx?raw=true) | See the Word layouts |
| [Sample inputs](samples/inputs) and [sample outputs](samples/outputs) | See invented examples and results |
| [Workspace page](founder-prep/assets/workspace.html) and [its source](founder-prep/src) | Read or edit the Artifact |
| [Skill folder](founder-prep) | Read the instructions Claude follows |

Every example here is invented. Search results and wording vary between runs; the layout and checks do not. The brief supports a decision. It does not replace diligence or legal and financial advice.
