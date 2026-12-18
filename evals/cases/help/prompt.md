---
runs: 3
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit]
---

I'm building the support site of an online store with Alpine.js and the Harmonia component library (`@codbex/harmonia`). Write the help center page as a single HTML file, `help.html`, that loads Harmonia and Alpine.js from a CDN with plain script tags.

The page has two parts side by side. On the left, a bordered panel holds tabs for Billing, Account and Shipping, and each tab lists a few common questions that expand to show their answer. On the right is a contact form with a name, an email, a topic and a message.
