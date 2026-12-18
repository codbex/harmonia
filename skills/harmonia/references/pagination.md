# Pagination

Divides content into discrete pages, allowing users to navigate large datasets or collections more easily. Pagination improves readability and helps users focus on manageable portions of content.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 21)
- Behavior (line 25)
- Directives (line 29)
- API (line 40)
  - Attributes (line 42)
  - Modifiers (line 62)
  - Data Slots (line 71)
- Accessibility (line 82)
- Examples (line 86)
  - Disabled link (line 119)
- Notes (line 153)

## Usage

Use pagination for tables, card grids, lists, or other content-heavy interfaces where displaying all items at once would overwhelm the user. Avoid excessive page counts without additional navigation aids, such as "jump to page" or filtering options.

## Behavior

The label of a previous or next link, written with `x-h-pagination-link-label`, is shown from the `sm` breakpoint up. On a narrower screen these links show only their icon.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-pagination`
- `x-h-pagination-content`
- `x-h-pagination-item`
- `x-h-pagination-link`
- `x-h-pagination-link-label`
- `x-h-pagination-ellipsis`

## API

### Attributes

#### x-h-pagination

| Attribute  | Type   | Required | Description                                                                                     |
| ---------- | ------ | -------- | ----------------------------------------------------------------------------------------------- |
| aria-label | string | false    | Names the navigation landmark. Defaults to `pagination`. `aria-labelledby` can name it instead. |

#### x-h-pagination-link

| Attribute | Type    | Required | Description                                                                                                                       |
| --------- | ------- | -------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `self`    | boolean | false    | Expression that is true while the link leads to the current page. The link is then highlighted and carries `aria-current="page"`. |

#### x-h-pagination-ellipsis

| Attribute  | Type   | Required | Description                                                                                                   |
| ---------- | ------ | -------- | ------------------------------------------------------------------------------------------------------------- |
| aria-label | string | false    | Names the ellipsis for assistive technology. Defaults to `More pages`. `aria-labelledby` can name it instead. |

### Modifiers

#### x-h-pagination-link

| Modifier | Description                                                                  |
| -------- | ---------------------------------------------------------------------------- |
| previous | Used when the link will lead to the previous page instead of a specific one. |
| next     | Used when the link will lead to the next page instead of a specific one.     |

### Data Slots

| Slot                    | Element                     |
| ----------------------- | --------------------------- |
| `pagination`            | `x-h-pagination`            |
| `pagination-content`    | `x-h-pagination-content`    |
| `pagination-item`       | `x-h-pagination-item`       |
| `pagination-link`       | `x-h-pagination-link`       |
| `pagination-link-label` | `x-h-pagination-link-label` |
| `pagination-ellipsis`   | `x-h-pagination-ellipsis`   |

## Accessibility

The label of a previous or next link names the link for assistive technology even when the text itself is not shown. A previous or next link written without a label needs an `aria-label`. The ellipsis is announced as an image with a name, so a screen reader user hears that pages are left out.

## Examples

```html
<nav x-h-pagination>
  <ul x-h-pagination-content>
    <li x-h-pagination-item>
      <a x-h-pagination-link.previous href="#">
        <svg x-h-lucide role="presentation" data-lucide="chevron-left"></svg>
        <span x-h-pagination-link-label>Previous</span>
      </a>
    </li>
    <li x-h-pagination-item>
      <a x-h-pagination-link="false" href="#">1</a>
    </li>
    <li x-h-pagination-item>
      <a x-h-pagination-link="true" href="#">2</a>
    </li>
    <li x-h-pagination-item>
      <a x-h-pagination-link="false" href="#">3</a>
    </li>
    <li x-h-pagination-item>
      <span x-h-pagination-ellipsis></span>
    </li>
    <li x-h-pagination-item>
      <a x-h-pagination-link.next href="#">
        <span x-h-pagination-link-label>Next</span>
        <svg x-h-lucide role="presentation" data-lucide="chevron-right"></svg>
      </a>
    </li>
  </ul>
</nav>
```

### Disabled link

A link with `aria-disabled="true"` is dimmed and cannot be clicked, such as the previous link on the first page. Write it without `href`, so the keyboard cannot reach it either, and with `role="link"`, so it is still announced as a link. A link written as a `<button>` takes the native `disabled` attribute instead.

```html
<nav x-h-pagination>
  <ul x-h-pagination-content>
    <li x-h-pagination-item>
      <a x-h-pagination-link.previous role="link" aria-disabled="true">
        <svg x-h-lucide role="presentation" data-lucide="chevron-left"></svg>
        <span x-h-pagination-link-label>Previous</span>
      </a>
    </li>
    <li x-h-pagination-item>
      <a x-h-pagination-link="true" href="#">1</a>
    </li>
    <li x-h-pagination-item>
      <a x-h-pagination-link="false" href="#">2</a>
    </li>
    <li x-h-pagination-item>
      <a x-h-pagination-link="false" href="#">3</a>
    </li>
    <li x-h-pagination-item>
      <a x-h-pagination-link.next href="#">
        <span x-h-pagination-link-label>Next</span>
        <svg x-h-lucide role="presentation" data-lucide="chevron-right"></svg>
      </a>
    </li>
  </ul>
</nav>
```

Full docs: https://www.codbex.com/harmonia/components/pagination.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
