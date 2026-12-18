---
runs: 3
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit]
---

I'm building the back office of a small web shop with Alpine.js and the Harmonia component library (`@codbex/harmonia`). Write the order list page as a single HTML file, `orders.html`, that loads Harmonia and Alpine.js from a CDN with plain script tags.

The page shows a card. At the top of the card, a header bar holds the title "Orders", a search field, and buttons to add an order and to export the list. Below it, a table lists ten sample orders with their number, customer, date, total and status, and each status is shown as a badge.
