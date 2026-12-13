# AGENTS.md

This project is a browser extension that changes how grades look on a live university page. Be careful with what runs on that page, and be clear about what you could and could not check.

For commands, layout, code style and commit format, read [CONTRIBUTING.md](CONTRIBUTING.md) first.

## Permissions

The README labels this project **AI:X**. You have wide freedom to work, with these limits:

- You can edit files and make commits.
- Only push, or open a PR, when the user asks.
- Do not commit or push to `main` unless the user explicitly asks.
- Changes to code which alters the extension (the content script and the grade code) go through a human for review.

## How to work here

- **Understand before you change.** Read the code that a change touches, and the lint rules that will judge it. The linter is strict, so a short look at its limits saves time.
- **Make small, verifiable steps.** Change one thing, run `bun run check`, then continue. Keep each commit to one logical change.
- **Let the tools help.** `bun run lint:fix` and `bun run format` fix many problems for you. Use them, then fix what is left by hand.
- **Prefer the simplest change that works.** Smaller functions and files are easier to read and to review here.
- **Leave generated files alone.** Build output and installed packages come and go. Edit the source, then rebuild.

## Decisions

- Make small code decisions yourself. Mention them in your final message so the user can change them.
- Ask the user first when a choice changes behavior, the UI, or the extension's manifest, such as permissions, host matches or storage.

## Reporting

- Say what you changed and why, and which alternatives you rejected.
- Say what you verified and what you only assumed.
