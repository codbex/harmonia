# Avatar

Represents a person, entity, or object using an image, icon, or text, such as a user photo, initials, or symbolic graphic. Avatars help provide visual context and identity within the interface.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 26)
- Directives (line 30)
- API (line 38)
  - Attributes (line 40)
  - Data Slots (line 49)
- Examples (line 57)
  - Default (line 59)
  - Fallback (line 68)
  - Big avatar (line 79)
  - Square avatar (line 88)
  - Text-only (line 99)
  - Icon-only (line 105)
  - Variants (line 113)
  - Colors (line 149)
  - Interactive (line 168)
- Notes (line 180)

## Usage

Use avatars to visually identify users or related entities in lists, profiles, or collaborative features. Show a photo when one is available, and initials or an icon otherwise.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-avatar`
- `x-h-avatar-image`
- `x-h-avatar-fallback`

## API

### Attributes

#### x-h-avatar

| Attribute    | Type                                                                                                                                                 | Required | Description                                                                                                               |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------- |
| data-variant | `primary`<br />`positive`<br />`negative`<br />`warning`<br />`information`                                                                          | false    | Semantic color state                                                                                                      |
| data-color   | `white`<br />`black`<br />`red`<br />`orange`<br />`yellow`<br />`green`<br />`teal`<br />`blue`<br />`indigo`<br />`purple`<br />`pink`<br />`gray` | false    | Fills the avatar solid with a standard palette color. Overrides `data-variant`. |

### Data Slots

| Slot              | Element               |
| ----------------- | --------------------- |
| `avatar`          | `x-h-avatar`          |
| `avatar-image`    | `x-h-avatar-image`    |
| `avatar-fallback` | `x-h-avatar-fallback` |

## Examples

### Default

```html
<div x-h-avatar>
  <img x-h-avatar-image src="/harmonia/logo/harmonia-square.svg" alt="@harmonia" />
  <div x-h-avatar-fallback>HM</div>
</div>
```

### Fallback

The fallback is shown when the image fails to load.

```html
<div x-h-avatar>
  <img x-h-avatar-image src="/harmonia/logo/missing.svg" alt="@harmonia" />
  <div x-h-avatar-fallback>HM</div>
</div>
```

### Big avatar

```html
<div x-h-avatar class="size-12">
  <img x-h-avatar-image src="/harmonia/logo/harmonia-square.svg" alt="@harmonia" />
  <div x-h-avatar-fallback>HM</div>
</div>
```

### Square avatar

You can change the avatar shape by using the `rounded-` classes.

```html
<div x-h-avatar class="rounded-md">
  <img x-h-avatar-image src="/harmonia/logo/harmonia-square.svg" alt="@harmonia" />
  <div x-h-avatar-fallback>HM</div>
</div>
```

### Text-only

```html
<div x-h-avatar>HM</div>
```

### Icon-only

```html
<div x-h-avatar>
  <svg x-h-icon data-icon="circle-user" role="img" aria-label="User"></svg>
</div>
```

### Variants

Inside an active sidebar menu button or menu nav, a variant avatar switches to the button's own foreground color so it stays legible.

```html
<div x-h-avatar data-variant="primary">
  <svg x-h-icon data-icon="circle-user" role="img" aria-label="user"></svg>
</div>

<div x-h-avatar data-variant="information">
  <svg x-h-icon data-icon="circle-info" role="img" aria-label="info"></svg>
</div>

<div x-h-avatar data-variant="warning">
  <svg x-h-icon data-icon="circle-warning" role="img" aria-label="warning"></svg>
</div>

<div x-h-avatar data-variant="positive">
  <svg x-h-icon data-icon="circle-success" role="img" aria-label="success"></svg>
</div>

<div x-h-avatar data-variant="negative">
  <svg x-h-icon data-icon="circle-error" role="img" aria-label="error"></svg>
</div>

<div x-h-avatar data-variant="primary">PR</div>

<div x-h-avatar data-variant="information">IN</div>

<div x-h-avatar data-variant="warning">WA</div>

<div x-h-avatar data-variant="positive">PO</div>

<div x-h-avatar data-variant="negative">NE</div>
```

### Colors

Use `data-color` to fill the avatar with a standard palette color, such as for color-coded initials.

```html
<div x-h-avatar data-color="red">RE</div>
<div x-h-avatar data-color="orange">OR</div>
<div x-h-avatar data-color="yellow">YE</div>
<div x-h-avatar data-color="green">GR</div>
<div x-h-avatar data-color="teal">TE</div>
<div x-h-avatar data-color="blue">BL</div>
<div x-h-avatar data-color="indigo">IN</div>
<div x-h-avatar data-color="purple">PU</div>
<div x-h-avatar data-color="pink">PI</div>
<div x-h-avatar data-color="gray">GY</div>
<div x-h-avatar data-color="white">WH</div>
<div x-h-avatar data-color="black">BK</div>
```

### Interactive

To make an avatar interactive, write it as a `button` when it acts on the page, or as an `a` with an `href` when it leads somewhere. An avatar on any other element is not interactive.

```html
<button x-h-avatar>HM</button>

<a x-h-avatar href="#interactive">HM</a>
```

Full docs: https://www.codbex.com/harmonia/components/avatar.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
