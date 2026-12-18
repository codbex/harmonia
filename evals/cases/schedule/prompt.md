---
runs: 3
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit]
---

I'm building a team planner with Alpine.js and the Harmonia component library (`@codbex/harmonia`). Write the schedule page as a single HTML file, `schedule.html`, that loads Harmonia and Alpine.js from a CDN with plain script tags.

On the left, a sidebar lists the team members, each with a checkbox to show or hide their meetings. The main area shows a calendar for picking a day and, beside it, the meetings of the checked members on that day, with a button to schedule a new meeting. Use a few sample meetings in the current week.
