# Accordion

Organizes related content into expandable and collapsible sections, allowing users to reveal or hide information as needed while keeping the interface clean and compact.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 26)
- Behavior (line 30)
- Directives (line 34)
- API (line 43)
  - Attributes (line 45)
  - Modifiers (line 65)
  - Data Slots (line 79)
- Accessibility (line 89)
- Examples (line 93)
  - Show only one section at a time (line 95)
  - Dynamic items (line 116)
  - Title written in the markup (line 140)
  - Default section (line 157)
  - Medium size (line 178)
  - Small size (line 199)
- Notes (line 222)

## Usage

Use accordions to group related content that doesn’t need to be visible all at once, such as FAQs, settings panels, or detailed lists. Section headers must be clear and descriptive. Avoid nesting too many accordions, as excessive collapsible layers can reduce usability and overwhelm users.

## Behavior

A title that comes from data is given as the header's expression, such as `x-h-accordion-trigger="entry.question"`. `x-text`, `x-html`, `x-h-translate`, `x-h-date-format` and `x-h-include` replace everything inside their element, the button the header holds included, so on the `x-h-accordion-trigger` element itself they throw an error.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-accordion`
- `x-h-accordion-item`
- `x-h-accordion-trigger`
- `x-h-accordion-content`

## API

### Attributes

#### x-h-accordion

| Attribute | Type                          | Required | Description                           |
| --------- | ----------------------------- | -------- | ------------------------------------- |
| data-size | `default`<br />`md`<br />`sm` | false    | Height of the accordion header items. |

#### x-h-accordion-item

| Attribute | Type   | Required | Description                                                                                                                    |
| --------- | ------ | -------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `self`    | string | false    | Sets the ID of the item. Expects a string literal or a reference to a variable. Useful when setting the default expanded item. |

#### x-h-accordion-trigger

| Attribute | Type   | Required | Description                                                                                                                                                                                                       |
| --------- | ------ | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `self`    | string | false    | Sets the title of the item. Expects a string literal or a reference to a variable. Replaces the text written inside the header, which is the title when the expression is missing or gives `null` or `undefined`. |

### Modifiers

#### x-h-accordion

| Modifier | Type   | Required | Description                                                                                                                                                                                        |
| -------- | ------ | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| single   | string | false    | Used when the accordion must show only one section at a time. Optionally, the id of the item that should be expanded by default can be set. Expects a string literal or a reference to a variable. |

#### x-h-accordion-item

| Modifier | Type   | Required | Description                                                                                                                 |
| -------- | ------ | -------- | --------------------------------------------------------------------------------------------------------------------------- |
| default  | string | false    | Accordion items are collapsed by default. If included, the item will be expanded by default. There can be only one default. |

### Data Slots

| Slot                | Element                                   |
| ------------------- | ----------------------------------------- |
| `accordion`         | `x-h-accordion`                           |
| `accordion-item`    | `x-h-accordion-item`                      |
| `accordion-header`  | `x-h-accordion-trigger`                   |
| `accordion-trigger` | Button created by `x-h-accordion-trigger` |
| `accordion-content` | `x-h-accordion-content`                   |

## Accessibility

Each content is a region named after its header, so screen reader users can jump to an open section. A `role` written on the content replaces it. In an accordion where many items can be open at once, `role="group"` keeps the contents out of the landmarks.

## Examples

### Show only one section at a time

```html
<div x-h-accordion.single="'itemId2'">
  <div x-h-accordion-item="'itemId1'">
    <h3 x-h-accordion-trigger="'Accordion Item 1'"></h3>
    <div x-h-accordion-content>
      Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
      Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.
    </div>
  </div>
  <div x-h-accordion-item="'itemId2'">
    <h3 x-h-accordion-trigger="'Accordion Item 2'"></h3>
    <div x-h-accordion-content>
      Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
      Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.
    </div>
  </div>
</div>
```

### Dynamic items

Because the item id is evaluated, items rendered with `x-for` can take their id from the iterated data, which keeps single mode working.

```html
<div
  x-data="{
    faq: [
      { id: 'faq-1', question: 'What is Harmonia?', answer: 'A UI component library for Alpine.js, built with Tailwind CSS.' },
      { id: 'faq-2', question: 'How do I install it?', answer: 'Add the harmonia.js script and the harmonia.css stylesheet to your page, after Alpine.js.' },
      { id: 'faq-3', question: 'Does it support dark mode?', answer: 'Yes, every component adapts to light and dark mode automatically.' }
    ]
  }"
  x-h-accordion.single
>
  <template x-for="entry in faq" :key="entry.id">
    <div x-h-accordion-item="entry.id">
      <h3 x-h-accordion-trigger="entry.question"></h3>
      <div x-h-accordion-content x-text="entry.answer"></div>
    </div>
  </template>
</div>
```

### Title written in the markup

A page rendered on the server can write each title inside its header. The second item's expression gives `null`, so its header shows the written title.

```html
<div x-data="{ warrantyTitle: null }" x-h-accordion>
  <div x-h-accordion-item>
    <h3 x-h-accordion-trigger>Shipping</h3>
    <div x-h-accordion-content>Orders leave the warehouse within two working days.</div>
  </div>
  <div x-h-accordion-item>
    <h3 x-h-accordion-trigger="warrantyTitle">Warranty</h3>
    <div x-h-accordion-content>Every product carries a two-year warranty.</div>
  </div>
</div>
```

### Default section

```html
<div x-h-accordion>
  <div x-h-accordion-item>
    <h3 x-h-accordion-trigger="'Accordion Item 1'"></h3>
    <div x-h-accordion-content>
      Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
      Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.
    </div>
  </div>
  <div x-h-accordion-item.default>
    <h3 x-h-accordion-trigger="'Accordion Item 2'"></h3>
    <div x-h-accordion-content>
      Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
      Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.
    </div>
  </div>
</div>
```

### Medium size

```html
<div x-h-accordion data-size="md">
  <div x-h-accordion-item>
    <h3 x-h-accordion-trigger="'Accordion Item 1'"></h3>
    <div x-h-accordion-content>
      Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
      Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.
    </div>
  </div>
  <div x-h-accordion-item>
    <h3 x-h-accordion-trigger="'Accordion Item 2'"></h3>
    <div x-h-accordion-content>
      Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
      Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.
    </div>
  </div>
</div>
```

### Small size

```html
<div x-h-accordion data-size="sm">
  <div x-h-accordion-item>
    <h3 x-h-accordion-trigger="'Accordion Item 1'"></h3>
    <div x-h-accordion-content>
      Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
      Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.
    </div>
  </div>
  <div x-h-accordion-item>
    <h3 x-h-accordion-trigger="'Accordion Item 2'"></h3>
    <div x-h-accordion-content>
      Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
      Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.
    </div>
  </div>
</div>
```

Full docs: https://www.codbex.com/harmonia/components/accordion.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
