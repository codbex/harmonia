---
runs: 3
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit]
---

I'm building a web app with Alpine.js and the Harmonia component library (`@codbex/harmonia`). Write the account page as a single HTML file, `account.html`, that loads Harmonia and Alpine.js from a CDN with plain script tags.

The page shows a profile card with the user's name, email and avatar, and a button to edit the profile. That button opens a dialog with fields for the name and the email, a switch for email notifications, and buttons to save or cancel. The card also has a button to delete the account, which asks for confirmation in a second dialog first.
