# Skill evals

These cases measure how often a coding agent breaks the rules of the Harmonia skill (the "Rules" list in `skills/harmonia/SKILL.md`) when it builds a page with it. Each case is a build request, and the same cases run with two versions of the skill, so the counts can be compared.

## Running

Run the evals by hand, and only when you decide a change calls for it, such as a new rule or a reworked workflow in the skill. Do not run them for every change. A full run starts 30 agent sessions that each build a whole page, so it takes a while and uses a lot of tokens on your Claude account.

```sh
npm run build
node evals/run.cjs <old-ref> <new-ref> [--runs N] [--case <glob>] [--max-cost-usd N] [--model <id>]
```

- **Refs.** A ref is a commit, or `worktree` for the skill in the working tree. `node evals/run.cjs HEAD worktree` compares the committed skill with your changes.
- **Runs.** Each version runs every case 3 times with Sonnet 5.5 through `claude -p`, five runs at a time. `--model` picks another model for both versions, such as `claude-haiku-5-5` for a cheaper run. Counts from different models cannot be compared. Every run gets a throwaway workspace that holds only that version of the skill, as a project skill in `.claude/skills/harmonia/`.
- **Your setup.** The runs use your own Claude Code setup: your plugins, your global `CLAUDE.md` and your hooks. Both versions share it, so it does not favor either one. The runner stops before the first run when a Harmonia plugin is installed, including one your organization adds, since it would compete with the skill under test.
- **Tools.** A run may use only the tools its case allows. It may run Bash only for the commands the skill's `allowed-tools` field allows. `claude -p` ignores that field in the `dontAsk` permission mode the runs use, so the runner passes the same rules on the command line, as an interactive session would apply them.
- **Cost.** The runs use your Claude account. Try a single run first with `--runs 1 --case orders`. `--max-cost-usd` skips a version's remaining runs once it has spent that much. A run that times out reports no cost, so the total can come out low.
- **Rendering.** The pages are rendered against `dist/`, so build first. A page that links `harmonia-extend.css` also needs `npm run extend-css:generate`.

Results go to `evals/results/<stamp>/`, which git ignores. `report.md` counts the violations of each rule for both versions and lists every run with its findings and the references it read. Each run's folder under `<old|new>/runs/` holds the page, a screenshot, `grade.json`, the agent's `trace.jsonl`, and `run.json` with the run's cost, duration and the plugins it loaded.

## Grading

`node evals/grade-rules.cjs <results dir>` grades the runs again without running the agents.

The grader renders each page in Chromium at 1440 by 900 pixels. Harmonia and Alpine.js come from `dist/` and `node_modules`, and every other request is blocked. It reports:

| Rule | What counts as a violation                                                                               |
| ---- | -------------------------------------------------------------------------------------------------------- |
| 1    | A docked toolbar, tab bar or expansion panel inset from its box                                          |
| 2    | Two borders that touch and read as one line                                                              |
| 3    | A table that shares a padded box with other content, without a border all around it or around its header |
| 4    | A button label over two words, shown or in an `x-text` literal                                           |
| 5    | A calendar or a slot picker inset from its box                                                           |
| 6    | A dialog with both `x-h-dialog-close` and a Cancel, Close or Dismiss button                              |
| 7    | A table alone in its box that is inset from it or has `data-border="true"`                               |

An inset is measured from the edge of the box, or from content beside the element in the same box, such as a sidebar next to the main area, since such content is not padding. A table is alone in its box when nothing else shows in that box, neither an element nor text.

Rules 4 and 6 are also checked in the markup, which reaches into templates and closed dialogs. Other content that shows only after a click, such as an open dialog or a second tab, is not measured. Runs that never loaded the skill, wrote no page or whose page never started are listed apart and left out of the counts. Check the screenshot of every run with a finding before trusting a count.

`node evals/grade-rules.cjs --self-test` checks the grader. A page that breaks every rule must report all seven, each "Wrong" example in the skill must report its rule, and each "Correct" example must report nothing. Grading and the self-test start no agents, so they use no tokens.

## Cases

`cases/<case>/prompt.md` holds the request, written the way a user would write it, without naming any rule. Its front matter sets the number of runs, the timeout in seconds and the tools the agent may use. Counts from different wordings cannot be compared, so after changing a case, run both versions again.
