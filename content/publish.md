# Find, upload and publish sessions with Peasant

For a coding agent, after https://peasantlabs.org/setup.md. Run the commands yourself. Never ask for, read or type a password, key or token. If a command fails or says something this page does not, stop and show the person the message.

- **Upload**: the session goes into the person's own account on village, the online app. Only they can read it.
- **Publish**: other people can read it there.

Do either only when the person asks for it, and only after the yes in step 4.

## Upload or publish a session

1. Run `peasant open`, so that Peasant has the newest messages, and take the session id from the end of the address. For another session, run `peasant open --session <id>`.
2. Run `peasant sessions review --session <id>`. Exit code 4 means it found something that Peasant would not hide. Show the person each line. It does not look for names, private talk or what a picture shows, so say if the session has any.
3. Run this. It uploads nothing. To publish to a collective, add `--collective "<name>"` for each one the person named:

   ```sh
   peasant village push --session <id> --dry-run --json
   ```

   If it says "not logged in", run `peasant village login` in the background. It opens a page in their browser and waits 5 minutes while they log in with GitHub. Then run the dry run again.

   Go on only if `verdict` is `will_publish` or `will_update`. Otherwise tell the person what it says. Then find out who can read it:
   - `visibility` is `private`, and `collectives` is empty: only the person.
   - `collectives` names some: their members too.
   - It also prints a line that starts with `auto-publish: rule`: if that line says "shared with their rule's collectives", their members too. The JSON does not show this.
   - `visibility` is `public`: anyone with the link.
   - `verdict` is `will_update`: everyone who can read it now, too. You cannot see who that is here, so say so.
4. Tell the person which session it is, and that the sessions it started go with it. Give them https://village.peasantlabs.org/privacy. Then ask the question that fits:
   - "Shall I upload it? Only you can read it."
   - "Shall I publish it to [collectives]? Their members can read it."
   - "Shall I publish it? Anyone with the link can read it."
   - "Shall I update it? Whoever can read it now sees the new version."
5. After their yes, run the same command with `--yes` in place of `--dry-run --json`. It does not ask again. It worked when the summary counts the session as new or updated. Say who can read it now.

They can also do this themselves, with the **publish** button on the session's page. To take a session back, see https://peasantlabs.org/docs#take-back.

## Find a session

Run `peasant sessions search "frost date" --json`, then `peasant open --session <id>` with the `sessionId` that fits. It matches whole words, so try other words if it finds nothing. The results can hold keys and personal details: do not pass them on.
