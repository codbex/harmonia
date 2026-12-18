# Coding Agents

Harmonia ships an agent-readable skill so coding agents (Claude Code, Hermes and others) know how to use every component correctly. Give your agent the skill, then describe what you want in plain language ("add a login form with an email and password field", "build a dashboard with a sidebar, stat cards and a data table") and it will reach for the right `x-h-*` directives instead of guessing.

::: info
The skill is generated from these same docs, so it always tracks the current version of the library.
:::

## Install

### Claude Code plugin

Install the plugin so the skill is discovered automatically:

```
/plugin marketplace add codbex/harmonia
/plugin install harmonia@codbex
```

The plugin installs the skill from the Harmonia repository, so it describes the latest version of the library. If your project uses an older version, use the manual setup below instead, which always matches the version you have installed.

### Manual (any agent that reads `.claude/skills`, `.hermes/skills`, etc.)

Add Harmonia to your project, which ships the skill inside the package at `node_modules/@codbex/harmonia/skills/harmonia/`:

```bash
npm install @codbex/harmonia
```

Then expose it in your project's `.claude/skills` or `.hermes/skills` folder.

For Claude:

::: code-group

```sh [Linux / macOS]
mkdir -p .claude/skills
ln -s ../../node_modules/@codbex/harmonia/skills/harmonia .claude/skills/harmonia
```

```powershell [Windows]
New-Item -ItemType Directory -Force .claude\skills
Copy-Item -Recurse node_modules\@codbex\harmonia\skills\harmonia .claude\skills\harmonia
```

:::

For Hermes:

::: code-group

```sh [Linux / macOS]
mkdir -p .hermes/skills
ln -s ../../node_modules/@codbex/harmonia/skills/harmonia .hermes/skills/harmonia
```

```powershell [Windows]
New-Item -ItemType Directory -Force .hermes\skills
Copy-Item -Recurse node_modules\@codbex\harmonia\skills\harmonia .hermes\skills\harmonia
```

:::

The link follows the package, so it stays current when you upgrade Harmonia. A copy does not, so copy the folder again after each upgrade.

Either way, point your agent at `skills/harmonia/SKILL.md` to start.

## What's included

- **`SKILL.md`** - the router. It describes the library, the steps of a task from checking the installed version to checking the finished page, the conventions that apply to every component (including `data-slot` as the stable way to select elements), notes that tell similar components apart, and an index that links to each reference.
- **`references/<name>.md`** - one focused reference per component, chart, layout, utility and plugin. Each lists the directive set, its attributes, whether it binds with `x-model`, its `data-slot` values, and working examples to adapt. A long reference opens with a list of its sections and examples, with the line each starts on, so an agent that reads only the start of the file still sees every example.
- **Guides** - installation, dark mode, theme customization, testing and extending the utility classes, as references of their own.
- **`references/utility-classes.md`** - the curated list of utility classes Harmonia actually ships, so an agent does not assume a Tailwind class that is not bundled. It links one reference per class family that explains what the classes do.
- **`references/utility-classes.txt` and `references/directives.txt`** - every class Harmonia ships and every directive, one per line, so an agent can look one up without reading a whole reference. Each directive names the reference that documents it.
- **`scripts/check-markup.cjs`** - a script without dependencies that lists, for the pages it is given, every Tailwind or Harmonia class that is not in Harmonia's class list and that no stylesheet of the project defines, and every `x-h-*` attribute that is not a directive. It reports only what it can be sure of. `--prefix=` gives it the prefix of a project that changed Alpine's, and `--no-classes` leaves the classes unchecked in a project whose stylesheets it cannot read, such as one that loads another library's stylesheet from a CDN. The agent runs it before it finishes a page, where Node.js is installed.
- **Rules** - the mistakes coding agents tend to make, each written as the rule to follow instead. `SKILL.md` lists them all, the references of the components they concern explain them, and `references/agent-guidelines.md` holds the ones that are not tied to one component.
- **`llms.txt`** - a compact index of the whole skill.

## How it works

An agent matches the skill on its description, then opens `SKILL.md` and reads the component index. From there it loads only the reference(s) it needs for the task at hand, rather than pulling the entire library into context. Before it finishes, it checks the page with the script and against the rules.

Harmonia components are Alpine directives: you add `x-h-*` attributes to plain HTML elements. There is no JSX and no component-tag syntax, so the references show real, copy-ready markup that an agent can drop straight into a page.

## Learn more

- Browse the full documentation at [codbex.com/harmonia](https://www.codbex.com/harmonia/).
- The skill and plugin live in the [Harmonia repository](https://github.com/codbex/harmonia) and are regenerated from the docs on every release.
- Full example applications live in the [templates](https://github.com/codbex/harmonia/tree/main/docs/public/templates) folder in the Harmonia repository.
