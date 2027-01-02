# Set up Peasant

This page tells a coding agent how to set up Peasant for the person it works with.

Peasant keeps the sessions of your coding agents on your computer, so you can find them, read them and share the ones you choose. Setup uploads and publishes nothing.

## Rules for the agent

- Run the commands yourself. The person only answers.
- Ask once, with the list in step 2, and wait for a yes before you install something or edit a file. The yes covers that list and nothing else. Uploading and publishing always need their own yes.
- Never use sudo or admin rights.
- Never ask for, read or type a password, key or token.
- Delete nothing.
- If a command fails, or its output does not fit this page, stop and show the person the message. If your app blocks a command, ask the person to allow it. Do not try another way.
- If you cannot run commands on the person's own computer, tell them to paste the same message into a coding agent there, and stop.

This page needs Peasant 0.51.1 or newer. If a command suggests `peasant kickstart`, do not run it: this page takes its place.

## 1. Look, and change nothing

Run `peasant version`, or `~/.local/bin/peasant version` if that is not found.

- 0.51.1 or newer: nothing to install.
- Older: run `peasant upgrade --dry-run`. It shows the plan.
- Not found, on macOS, Linux, WSL or Git Bash: run the command below. It shows the plan and ends with "nothing was changed", which is right here.
- Not found, in Windows PowerShell: the plan is the newest release from github.com/peasant-labs/peasant, checked against its checksums, to `%USERPROFILE%\.local\bin\peasant.exe`.

```sh
curl -fsSL https://peasantlabs.org/install | bash 2>&1 | cat
```

## 2. Ask once

Send one message with what you found, and wait for the answer. Leave out what does not apply:

> Here is what I would do:
>
> 1. Install Peasant [version] from github.com/peasant-labs/peasant to [folder], and add that folder to your PATH with one line in [shell profile].
> 2. Copy the sessions of [this folder] into Peasant's own folder on this computer. Tell me if you want other projects instead or too, or all of them.
> 3. Add this session to Peasant and open it in your browser, also if you leave its project out of 2.
> 4. Add the Peasant plugin to Claude Code for all your projects, so you can type /peasant in any session. It also brings `/peasant auto`, which uploads a repository's new sessions on every git push without asking each time, and shares them with the collectives you last published to. That is off until you type it in that repository.
>
> Nothing gets uploaded or published. Shall I go ahead, or leave something out?

Item 4 is for Claude Code only. If they say yes to part of it, do that part.

## 3. Do what they said yes to

**Install.** It worked when you see `✓ installed`.

```sh
curl -fsSL https://peasantlabs.org/install | PEASANT_YES=1 bash
```

In Windows PowerShell:

```powershell
$env:PEASANT_YES = '1'; irm https://peasantlabs.org/install.ps1 | iex
```

To upgrade instead, run `peasant upgrade --yes`. If the installer says the folder "is not on your PATH yet", do what it prints, if that was in the list. As long as `peasant` is not found, use the full path: `~/.local/bin/peasant`, or `& "$env:USERPROFILE\.local\bin\peasant.exe"` in PowerShell.

**Add the projects.** Once for each folder they named:

```sh
peasant harvest --project "<folder>"
```

It worked when you see a line such as `indexed 2 new sessions` or `nothing new`. `No sessions found` is normal for a folder in which no agent has worked yet. A plain `peasant harvest` adds every project, so run that only if they said all.

**Open this session.** This opens the session you are in now, whatever folder you run it from.

```sh
peasant open
```

It prints the title and the address. Check that it is this session. Apps other than Claude Code, Codex, OpenCode and Pi do not say which session this is: there it opens the newest one of the folder you run it in. If it says "no session was found", look for the id in `peasant sessions list --json` and run `peasant open --session <id>`.

**Add the plugin**, in Claude Code only:

```sh
claude plugin marketplace add peasant-labs/peasant-plugins
claude plugin install peasant@peasant-plugins
```

## 4. Report

End with this, and only with what you checked. If a step did not work, say which one and why.

> Peasant [version] is set up. Nothing was uploaded or published.
>
> - Projects: [folders], [number] sessions
> - This session: [address]
> - /peasant: works from the next Claude Code session you start
>
> Peasant keeps running in the background; `peasant web stop` stops it. Its other pages first show a short setup, with these projects already ticked. Import there to save the choice.
>
> You can now ask me to find an old session, add another project, or upload or publish this one.

To find, upload or publish a session, read https://peasantlabs.org/publish.md first. Never upload or publish without it.
