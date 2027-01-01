# Set up Peasant

This page tells a coding agent how to set up Peasant for the person it works with. You can also read it yourself and do each step by hand.

Peasant keeps the sessions of your coding agents on your computer, so you can find them, read them and share the ones you choose. Setup publishes nothing.

## Rules for the agent

- Say what a step changes and wait for a yes before you install something, edit a file or publish.
- Never use sudo or admin rights.
- Never ask for, read or type a password, key or token. The person logs in themselves, in their browser.
- Delete nothing.
- If a command fails, or its output does not fit this page, stop. Show the person the message and say what you suggest.
- If your app blocks a command, ask the person to allow it. Do not look for a way around it.
- If you cannot run commands on the person's computer, say so and stop.

This page was written for Peasant 0.51.0. `peasant <command> --help` describes the version you have. Some commands suggest `peasant kickstart`. That is setup for a person at a terminal: do not run it, because this page takes its place.

## 1. Install

Run `peasant version`, or `~/.local/bin/peasant version` if that is not found. If it prints 0.51.0 or newer, go to step 2. If it prints an older version, show the person what `peasant upgrade --dry-run` prints, and run `peasant upgrade --yes` after their yes.

**macOS, Linux, WSL, and Git Bash on Windows.** First show the plan. This command changes nothing. It ends with "no terminal to ask for confirmation, so nothing was changed", which is right here.

```sh
curl -fsSL https://peasantlabs.org/install | bash 2>&1 | cat
```

Tell the person the version, where it comes from, the folder, and the line in their shell profile if the plan names one. After their yes, install:

```sh
curl -fsSL https://peasantlabs.org/install | PEASANT_YES=1 bash
```

It worked when you see `✓ installed`. If it also says that the folder "is not on your PATH yet", it prints the line to add and the file. Add it if the person said yes to that. As long as `peasant` is not found, write `~/.local/bin/peasant` where this page says `peasant`.

**Windows PowerShell.** Tell the person the plan: the newest release from github.com/peasant-labs/peasant, checked against its checksums, goes to `%USERPROFILE%\.local\bin\peasant.exe`. After their yes, install:

```powershell
$env:PEASANT_YES = '1'; irm https://peasantlabs.org/install.ps1 | iex
```

If the folder is not on the PATH, it prints the command that adds it. Ask before you run that one. As long as `peasant` is not found, write `& "$env:USERPROFILE\.local\bin\peasant.exe"` where this page says `peasant`.

If the download or the checksum check fails, stop. Do not install it another way.

## 2. Choose the projects

Ask: "Which projects should Peasant include: only this one, some others too, or all of them?" Name the folder you are in. Peasant copies the sessions of those projects to its own folder on this computer. For each project they name, run:

```sh
peasant harvest --project "<folder>"
```

For all of them, run `peasant harvest`. It worked when you see a line such as `indexed 2 new sessions` or `nothing new`. The line "peasant isn't set up yet, so it uses the defaults" is normal. So is `No sessions found` for a folder in which no agent has worked yet: go on, and check the folder only if the person expected sessions there. If it says `doesn't exist`, check the folder.

This choice is not saved. Use `--project` each time, because a plain `peasant harvest` adds every project.

If you have just installed Peasant and the person would rather pick from a list, do this instead: run `peasant web start --background`. Setup opens in their browser. After three short parts they tick the projects, press import and tell you when they are done. That choice is saved.

## 3. Open this session

This adds the session you are in now to Peasant and opens it, whatever folder you run it from. If this session's folder is not one of the projects from step 2, ask first. For another session, run `peasant open --session <id>`.

```sh
peasant open
```

Apps other than Claude Code, Codex, OpenCode and Pi do not tell Peasant which session this is. There it opens the newest one of the folder you run it in, so run it in this session's folder.

It starts Peasant on this computer, opens the browser, and prints the title, usually the session's first message, and the address, which ends with the session id. Check that it is this session and give the person the address. Do not open it a second time. If it says "no session was found", look for its id in `peasant sessions list --json`.

Tell the person two things:

- Peasant keeps running in the background. `peasant web stop` stops it.
- If they chose projects with you in the chat, other pages in Peasant first show a short setup. At its last part, "first sessions", choose **skip for now**. Importing there can add projects they left out.

## 4. In Claude Code: add /peasant

Skip this step in any other app. Ask: "Shall I add the Peasant plugin to Claude Code? Then you can type /peasant in any session to open it in Peasant." It changes their Claude Code settings for all projects. Tell them that it also brings `/peasant auto`, which publishes a repository's new sessions on every git push without asking each time, and that this is off until they type it in that repository. After their yes, run:

```sh
claude plugin marketplace add peasant-labs/peasant-plugins
claude plugin install peasant@peasant-plugins
```

It works from the next session they start. If step 1 added Peasant to the PATH, they start that session from a new terminal. If `claude` is not found, they can type `/plugin marketplace add peasant-labs/peasant-plugins` and then `/plugin install peasant@peasant-plugins` in Claude Code.

## 5. Say what they can ask for next

Say that Peasant is set up and that nothing was published. Then name these, and do them only when asked:

**"Publish this session."** This sends it to village, the online app. Use the session id from step 3.

1. Run `peasant open` again, so that Peasant has the newest messages. Then run `peasant sessions review --session <id>`. It exits with 4 when it found something that Peasant would not hide. Show the person each line. It does not look for names, private talk or what a picture shows, so say if the session has any.
2. Run `peasant village push --session <id> --dry-run --json`. It publishes nothing. If it says "not logged in", run `peasant village login` in the background: it opens a page in the browser, prints the same link and waits 5 minutes. The person logs in there with GitHub. The link works only on this computer. Then run the dry run again. Go on only if the session's `verdict` is `will_publish` or `will_update`; otherwise tell the person what it says.
3. Tell the person which session it is, and who can read it: `private` with no collectives means only them. Sessions that this one started go with it. Give them the privacy notice, https://village.peasantlabs.org/privacy. Ask: "Shall I publish it?"
4. After their yes, run `peasant village push --session <id>`. It publishes at once and does not ask again. It worked when the summary counts the session as new or updated. Otherwise show the message. They can also press **publish** on the session's page themselves.

**"Find my session about the frost date."** Run `peasant sessions search "frost date" --json`, then `peasant open --session <id>` with the `sessionId` that fits. It matches whole words, so try other words if it finds nothing. The results can hold keys and personal details: do not pass them on.

**"Add another project."** Do step 2 for that folder.

The docs say more: https://peasantlabs.org/docs
