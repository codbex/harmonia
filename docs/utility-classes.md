---
outline: deep
---

# Utility classes

Harmonia is built on **TailwindCSS**, which means you have access to a familiar set of utility classes for styling your components. Most classes either directly map to those in Tailiwnd or work in a very similar way, so you can quickly apply spacing, typography, colors, and other styles without writing custom CSS from scratch.

This approach gives you the best of both worlds: **the flexibility of Tailwind** with the **ready-to-use, pre-styled components of Harmonia**, letting you build consistent, responsive interfaces faster.

Harmonia ships a curated subset of Tailwind, so a class that is not documented in this section does not exist at runtime.

::: tip Any other Tailwind CSS class
[Extend Utility Classes](/extend-utility-classes) adds any class Tailwind CSS can generate, at any value and with any variant, in a small stylesheet you load after `harmonia.css`. That includes:

- a breakpoint on a class Harmonia ships without one, such as `md:border-r`, `max-md:border-0` or `lg:pl-8`
- a value outside Harmonia's scale, such as `h-80`, `gap-20` or `h-[37rem]`
- a state or media variant, such as `odd:bg-muted` or `print:hidden`
- a utility Harmonia does not ship at all, such as `break-all` or `select-all`

Only the classes Harmonia defines itself, such as `hbox`, `vbox`, `tile-*` and `fade-*`, cannot get new variants this way.
:::
