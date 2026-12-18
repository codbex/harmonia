# Carousel

A slideshow that cycles through a set of slides one at a time, with previous/next controls, indicator dots, keyboard navigation, wraparound looping, and optional autoplay.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 28)
- Directives (line 32)
- API (line 42)
  - Attributes (line 44)
  - Modifiers (line 64)
  - Model (line 73)
  - Events (line 77)
  - Data Slots (line 83)
- Keyboard Handling (line 93)
- Accessibility (line 104)
- Examples (line 108)
  - Basic (line 110)
  - Autoplay (line 133)
  - Without looping (line 154)
  - Text slides (line 174)
  - Changing slides (line 197)
  - Bound slide (line 237)
- Notes (line 275)

## Usage

Use a carousel to present a small, ordered set of equally important items in a limited space, such as featured images or promotional highlights. Keep the number of slides low and give each slide meaningful content, since only one is visible at a time. Avoid autoplay for essential content, since it can move on before a user has finished reading.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-carousel`
- `x-h-carousel-content`
- `x-h-carousel-item`
- `x-h-carousel-control`
- `x-h-carousel-indicators`

## API

### Attributes

#### x-h-carousel

| Attribute       | Type    | Required | Description                                                                                                                                                     |
| --------------- | ------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| data-autoplay   | boolean | false    | Auto-advances the slides. Pauses on hover and focus.                                                                                                            |
| data-interval   | number  | false    | Milliseconds between auto-advances (Defaults to `5000`). Only applies with `data-autoplay`.                                                                     |
| data-loop       | boolean | false    | Wraps around at the ends. On by default. Set `data-loop="false"` to stop at the first/last slide.                                                               |
| data-start      | number  | false    | Zero-based index of the slide shown first (Defaults to `0`). Ignored when `x-model` holds an index.                                                             |
| data-item-label | string  | false    | Template for each slide's accessible name. `{index}` and `{count}` are substituted. Defaults to `{index} of {count}`. An `aria-label` on the slide itself wins. |

#### x-h-carousel-indicators

| Attribute        | Type   | Required | Description                                                                     |
| ---------------- | ------ | -------- | ------------------------------------------------------------------------------- |
| data-slide-label | string | false    | Prefix for each dot's accessible name (Defaults to `"Slide"`, as in `Slide 1`). |

The `x-h-carousel-control` buttons take a default `aria-label` per direction. Override it with your own `aria-label`.

### Modifiers

#### x-h-carousel-control

| Modifier | Type    | Required | Description                                       |
| -------- | ------- | -------- | ------------------------------------------------- |
| previous | boolean | false    | Makes the control go to the previous slide.       |
| next     | boolean | false    | Makes the control go to the next slide (default). |

### Model

Bind a number with `x-model` to the zero-based index of the shown slide. The model follows every move, including when a slide before the shown one is added or removed. Writing to it shows that slide straight away, without the slide animation, and takes precedence over `data-start`. A value outside the slides shows the first or last slide and is written back, and a value that is not a whole number is ignored. `x-model`'s event modifiers (`.lazy`, `.change`, `.blur`, `.enter`) are not supported and log an error, the model always updates immediately.

### Events

| Event  | Description                                                                                                                                                                                                           |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| change | Fired when the index of the shown slide changes, through navigation or because slides were added, removed or moved. Not fired when the page writes to `x-model`. The new zero-based index is in `event.detail.value`. |

### Data Slots

| Slot                  | Element                   |
| --------------------- | ------------------------- |
| `carousel`            | `x-h-carousel`            |
| `carousel-content`    | `x-h-carousel-content`    |
| `carousel-item`       | `x-h-carousel-item`       |
| `carousel-control`    | `x-h-carousel-control`    |
| `carousel-indicators` | `x-h-carousel-indicators` |

## Keyboard Handling

In the carousel, a control or a dot has focus:

- `Left` - Go to the previous slide.
- `Right` - Go to the next slide.
- `Home` - Go to the first slide.
- `End` - Go to the last slide.

The previous/next controls and indicator dots are ordinary buttons and are reachable with `Tab`. `Tab` skips the slides that are off screen, and keys pressed inside a slide, such as in a text field, stay with the slide's content. When a slide leaves the screen while it holds focus, focus moves to the carousel.

## Accessibility

The carousel is a `role="region"` named "Carousel" with the role description "carousel". Each slide is a `role="group"` named "N of M" with the role description "slide", and is hidden from assistive technology while off screen. An `aria-label` or `aria-labelledby` written on any part replaces its default name, and an `aria-roledescription` on the carousel or a slide replaces its role description. The controls are named "Previous slide" and "Next slide", the dot group "Choose slide" and each dot "Slide N". The active dot carries `aria-current`. Autoplay pauses while the carousel is hovered or focused, so users are not rushed, and the slide animation is off when the user prefers reduced motion.

## Examples

### Basic

The empty `x-h-carousel-indicators` container fills itself with one dot per slide.

```html
<div id="carousel-basic" x-h-carousel class="rounded-lg">
  <div x-h-carousel-content>
    <div x-h-carousel-item>
      <img src="/harmonia/photos/ignartonosbg-mountains.jpg" alt="Mountains" class="size-full object-cover" />
    </div>
    <div x-h-carousel-item>
      <img src="/harmonia/photos/ignartonosbg-fences.jpg" alt="Fences" class="size-full object-cover" />
    </div>
    <div x-h-carousel-item>
      <img src="/harmonia/photos/ignartonosbg-foxtail-grass.jpg" alt="Foxtail grass" class="size-full object-cover" />
    </div>
  </div>
  <button x-h-carousel-control.previous></button>
  <button x-h-carousel-control.next></button>
  <div x-h-carousel-indicators></div>
</div>
```

### Autoplay

```html
<div id="carousel-autoplay" x-h-carousel data-autoplay data-interval="3000" class="rounded-lg">
  <div x-h-carousel-content>
    <div x-h-carousel-item>
      <img src="/harmonia/photos/ignartonosbg-orange-juice.jpg" alt="Orange juice" class="size-full object-cover" />
    </div>
    <div x-h-carousel-item>
      <img src="/harmonia/photos/ignartonosbg-mountain.jpg" alt="Mountain" class="size-full object-cover" />
    </div>
    <div x-h-carousel-item>
      <img src="/harmonia/photos/ignartonosbg-mountains.jpg" alt="Mountains" class="size-full object-cover" />
    </div>
  </div>
  <button x-h-carousel-control.previous></button>
  <button x-h-carousel-control.next></button>
  <div x-h-carousel-indicators></div>
</div>
```

### Without looping

With `data-loop="false"` the carousel stops at the first and last slide, and the controls disable themselves at the ends.

```html
<div id="carousel-no-loop" x-h-carousel data-loop="false" class="rounded-lg">
  <div x-h-carousel-content>
    <div x-h-carousel-item>
      <img src="/harmonia/photos/ignartonosbg-fences.jpg" alt="Fences" class="size-full object-cover" />
    </div>
    <div x-h-carousel-item>
      <img src="/harmonia/photos/ignartonosbg-foxtail-grass.jpg" alt="Foxtail grass" class="size-full object-cover" />
    </div>
  </div>
  <button x-h-carousel-control.previous></button>
  <button x-h-carousel-control.next></button>
  <div x-h-carousel-indicators></div>
</div>
```

### Text slides

The slides can hold any content, not just images.

```html
<div id="carousel-text" x-h-carousel class="rounded-lg border">
  <div x-h-carousel-content>
    <div x-h-carousel-item class="flex items-center justify-center bg-secondary p-10 text-center" style="height: 12rem">
      <span class="text-lg font-medium">First slide</span>
    </div>
    <div x-h-carousel-item class="flex items-center justify-center bg-secondary p-10 text-center" style="height: 12rem">
      <span class="text-lg font-medium">Second slide</span>
    </div>
    <div x-h-carousel-item class="flex items-center justify-center bg-secondary p-10 text-center" style="height: 12rem">
      <span class="text-lg font-medium">Third slide</span>
    </div>
  </div>
  <button x-h-carousel-control.previous></button>
  <button x-h-carousel-control.next></button>
  <div x-h-carousel-indicators></div>
</div>
```

### Changing slides

Slides can come from an `x-for` over a list that changes. The dots and each slide's "N of M" name follow the slides as they are added, removed or moved, and the carousel stays on the slide it shows. When the shown slide is removed, the one after it takes its place, or the new last one when it was the last.

```html
<div
  x-data="{
    gallery: [
      { src: '/harmonia/photos/ignartonosbg-mountains.jpg', alt: 'Mountains' },
      { src: '/harmonia/photos/ignartonosbg-fences.jpg', alt: 'Fences' },
      { src: '/harmonia/photos/ignartonosbg-foxtail-grass.jpg', alt: 'Foxtail grass' },
      { src: '/harmonia/photos/ignartonosbg-mountain.jpg', alt: 'Mountain' },
    ],
    photos: [],
    current: 0,
    init() {
      this.photos = [...this.gallery];
    },
  }"
  class="flex flex-col gap-4"
>
  <div id="carousel-changing" x-h-carousel x-model="current" class="rounded-lg">
    <div x-h-carousel-content>
      <template x-for="photo in photos" :key="photo.src">
        <div x-h-carousel-item>
          <img :src="photo.src" :alt="photo.alt" class="size-full object-cover" />
        </div>
      </template>
    </div>
    <button x-h-carousel-control.previous></button>
    <button x-h-carousel-control.next></button>
    <div x-h-carousel-indicators></div>
  </div>
  <div class="flex flex-wrap gap-2">
    <button x-h-button data-variant="outline" :disabled="photos.length < 2" @click="photos.splice(current, 1)">Remove</button>
    <button x-h-button data-variant="outline" :disabled="photos.length === gallery.length" @click="photos = [...gallery]">Restore all</button>
  </div>
</div>
```

### Bound slide

With `x-model`, the page can show any slide and always knows which one is shown. The buttons jump to a photo, and the pressed button follows the carousel.

```html
<div
  x-data="{
    index: 1,
    photos: [
      { src: '/harmonia/photos/ignartonosbg-mountains.jpg', alt: 'Mountains' },
      { src: '/harmonia/photos/ignartonosbg-fences.jpg', alt: 'Fences' },
      { src: '/harmonia/photos/ignartonosbg-foxtail-grass.jpg', alt: 'Foxtail grass' },
    ],
  }"
  class="flex flex-col gap-4"
>
  <div class="flex flex-wrap gap-2">
    <template x-for="(photo, i) in photos" :key="photo.src">
      <button x-h-button data-variant="outline" :aria-pressed="index === i" @click="index = i" x-text="photo.alt"></button>
    </template>
  </div>
  <div id="carousel-model" x-h-carousel x-model="index" class="rounded-lg">
    <div x-h-carousel-content>
      <template x-for="photo in photos" :key="photo.src">
        <div x-h-carousel-item>
          <img :src="photo.src" :alt="photo.alt" class="size-full object-cover" />
        </div>
      </template>
    </div>
    <button x-h-carousel-control.previous></button>
    <button x-h-carousel-control.next></button>
    <div x-h-carousel-indicators></div>
  </div>
</div>
```

Full docs: https://www.codbex.com/harmonia/components/carousel.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
