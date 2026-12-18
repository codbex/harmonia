---
runs: 3
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit]
---

I'm building a web mail client with Alpine.js and the Harmonia component library (`@codbex/harmonia`). Write the mail page as a single HTML file, `mail.html`, that loads Harmonia and Alpine.js from a CDN with plain script tags.

The page fills the window with three columns the user can resize: the folders, the messages in the chosen folder, and the open message. Each column has a header bar at the top. Above the open message are actions to reply, forward and delete it. Use a handful of sample messages.
