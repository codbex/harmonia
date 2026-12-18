# Icon

Renders an SVG icon or image, loaded from a link or taken from a set of built-in icons. Its fill follows the text color unless it has a `fill-` class.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 22)
- Directive (line 26)
- API (line 30)
  - Attributes (line 32)
  - Built-in icons (line 43)
  - Data Slots (line 93)
- Examples (line 99)
  - SVG image (line 101)
  - SVG icon (line 107)
  - SVG icon with custom fill color (line 113)
  - Harmonia Icons (line 122)
- Notes (line 172)

## Usage

Use it for small interface symbols or for a full SVG illustration. Pair an icon with a label or clear context rather than letting it carry meaning alone.

## Directive

- `x-h-icon`

## API

### Attributes

| Attribute | Type                     | Required | Description                                                                                                                                                                                   |
| --------- | ------------------------ | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| data-icon | string                   | false    | Name of a built-in icon (see the list below). Ignored when `data-link` is set. The icon updates when a bound value changes.                                                                   |
| data-link | url                      | false    | URL of an SVG file to load. Loaded again when a bound value changes. A file that cannot be loaded leaves the icon empty, and an HTTP error, such as a missing file, is logged in the console. |
| role      | `img`<br/>`presentation` | true     | `presentation` hides a decorative icon from assistive technologies. `img` exposes an icon that carries meaning and needs an `aria-label` or `aria-labelledby`.                                |

> **Note:**
> An icon has no fixed size. Inside a button, menu or sidebar it is sized for you. Elsewhere, such as in a card or a plain `<div>` or `<span>`, give it a size class such as `size-4`.

### Built-in icons

Set `data-icon` to one of these names instead of using `data-link`.

| Name              | Description                            |
| ----------------- | -------------------------------------- |
| calendar          | Calendar icon                          |
| check             | Check icon                             |
| chevron-down      | Chevron down icon                      |
| chevron-left      | Chevron left icon                      |
| chevron-right     | Chevron right icon                     |
| chevrons-left     | Chevrons left icon                     |
| chevrons-right    | Chevrons right icon                    |
| clock             | Clock icon                             |
| search            | Search icon                            |
| eye               | Show/Eye icon                          |
| eye-off           | Hide/Eye off icon                      |
| ellipsis          | Ellipsis icon                          |
| ellipsis-vertical | Vertical ellipsis icon                 |
| minus             | Minus icon                             |
| plus              | Plus icon                              |
| close             | Close/Cancel icon                      |
| bell              | Bell icon                              |
| trash             | Delete/Trash icon                      |
| mail              | Mail icon                              |
| inbox             | Inbox icon                             |
| send              | Send icon                              |
| export            | Export/Download icon                   |
| download          | Alias of `export`                      |
| import            | Import/Upload icon                     |
| upload            | Alias of `import`                      |
| file              | File icon                              |
| link              | Link icon                              |
| edit              | Edit icon                              |
| menu              | Menu icon                              |
| reply             | Reply icon                             |
| refresh           | Refresh icon                           |
| play              | Play icon                              |
| pause             | Pause icon                             |
| circle-info       | Information icon in a circle           |
| circle-warning    | Warning icon in a circle               |
| circle-error      | Error icon in a circle                 |
| circle-success    | Success icon in a circle               |
| circle-unknown    | Unknown/Question mark icon in a circle |
| circle-user       | User icon in a circle                  |
| home              | Home icon                              |
| star              | Filled star icon                       |
| star-hollow       | Hollow/outline star icon               |
| star-half         | Half-filled star icon                  |

### Data Slots

| Slot   | Element    |
| ------ | ---------- |
| `icon` | `x-h-icon` |

## Examples

### SVG image

```html
<svg x-h-icon data-link="/harmonia/logo/harmonia.svg" role="img" aria-label="Harmonia logo"></svg>
```

### SVG icon

```html
<svg x-h-icon class="size-8" data-link="/harmonia/logo/harmonia-symbolic.svg" role="presentation"></svg>
```

### SVG icon with custom fill color

```html
<svg x-h-icon class="size-8 fill-positive" data-link="/harmonia/logo/harmonia-symbolic.svg" role="presentation"></svg>
<svg x-h-icon class="size-8 fill-negative" data-link="/harmonia/logo/harmonia-symbolic.svg" role="presentation"></svg>
<svg x-h-icon class="size-8 fill-warning" data-link="/harmonia/logo/harmonia-symbolic.svg" role="presentation"></svg>
<svg x-h-icon class="size-8 fill-information" data-link="/harmonia/logo/harmonia-symbolic.svg" role="presentation"></svg>
```

### Harmonia Icons

The icons below ship with Harmonia. Reference one by its name with `data-icon`, or click an icon in the preview to copy its markup.

```html
<svg x-h-icon data-icon="calendar" role="img" aria-label="calendar"></svg>
<svg x-h-icon data-icon="check" role="img" aria-label="check"></svg>
<svg x-h-icon data-icon="chevron-down" role="img" aria-label="chevron down"></svg>
<svg x-h-icon data-icon="chevron-left" role="img" aria-label="chevron left"></svg>
<svg x-h-icon data-icon="chevron-right" role="img" aria-label="chevron right"></svg>
<svg x-h-icon data-icon="chevrons-left" role="img" aria-label="chevrons left"></svg>
<svg x-h-icon data-icon="chevrons-right" role="img" aria-label="chevrons right"></svg>
<svg x-h-icon data-icon="clock" role="img" aria-label="clock"></svg>
<svg x-h-icon data-icon="search" role="img" aria-label="search"></svg>
<svg x-h-icon data-icon="eye" role="img" aria-label="eye"></svg>
<svg x-h-icon data-icon="eye-off" role="img" aria-label="eye off"></svg>
<svg x-h-icon data-icon="ellipsis" role="img" aria-label="ellipsis"></svg>
<svg x-h-icon data-icon="ellipsis-vertical" role="img" aria-label="ellipsis vertical"></svg>
<svg x-h-icon data-icon="minus" role="img" aria-label="minus"></svg>
<svg x-h-icon data-icon="plus" role="img" aria-label="plus"></svg>
<svg x-h-icon data-icon="close" role="img" aria-label="close"></svg>
<svg x-h-icon data-icon="bell" role="img" aria-label="bell"></svg>
<svg x-h-icon data-icon="trash" role="img" aria-label="trash"></svg>
<svg x-h-icon data-icon="mail" role="img" aria-label="mail"></svg>
<svg x-h-icon data-icon="inbox" role="img" aria-label="inbox"></svg>
<svg x-h-icon data-icon="send" role="img" aria-label="send"></svg>
<svg x-h-icon data-icon="export" role="img" aria-label="export"></svg>
<svg x-h-icon data-icon="import" role="img" aria-label="import"></svg>
<svg x-h-icon data-icon="file" role="img" aria-label="file"></svg>
<svg x-h-icon data-icon="link" role="img" aria-label="link"></svg>
<svg x-h-icon data-icon="edit" role="img" aria-label="edit"></svg>
<svg x-h-icon data-icon="menu" role="img" aria-label="menu"></svg>
<svg x-h-icon data-icon="reply" role="img" aria-label="reply"></svg>
<svg x-h-icon data-icon="refresh" role="img" aria-label="refresh"></svg>
<svg x-h-icon data-icon="play" role="img" aria-label="play"></svg>
<svg x-h-icon data-icon="pause" role="img" aria-label="pause"></svg>
<svg x-h-icon data-icon="circle-info" role="img" aria-label="information"></svg>
<svg x-h-icon data-icon="circle-warning" role="img" aria-label="warning"></svg>
<svg x-h-icon data-icon="circle-error" role="img" aria-label="error"></svg>
<svg x-h-icon data-icon="circle-success" role="img" aria-label="success"></svg>
<svg x-h-icon data-icon="circle-unknown" role="img" aria-label="unknown"></svg>
<svg x-h-icon data-icon="circle-user" role="img" aria-label="user"></svg>
<svg x-h-icon data-icon="home" role="img" aria-label="home"></svg>
<svg x-h-icon data-icon="star" role="img" aria-label="star"></svg>
<svg x-h-icon data-icon="star-hollow" role="img" aria-label="star hollow"></svg>
<svg x-h-icon data-icon="star-half" role="img" aria-label="star half"></svg>
```

Full docs: https://www.codbex.com/harmonia/components/icon.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
