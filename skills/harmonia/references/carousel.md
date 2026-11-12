# Carousel

A slideshow that cycles through a set of slides one at a time, with previous/next controls, indicator dots, keyboard navigation, wraparound looping, and optional autoplay.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Usage

Use a carousel to present a small, ordered set of equally important items in a limited space, such as featured images or promotional highlights. Keep the number of slides low and give each slide meaningful content, since only one is visible at a time. Wrap the slides in `x-h-carousel-content` and mark each with `x-h-carousel-item`. Add `x-h-carousel-control.previous` / `x-h-carousel-control.next` buttons and an empty `x-h-carousel-indicators` container, which fills itself with one dot per slide. Avoid autoplay for essential content, since it can move on before a user has finished reading.

## Behavior

The slides can come from a list that changes, such as an `x-for` over a gallery. The count, the dots and each slide's "N of M" name follow the slides in their order on the page as slides are added, removed or moved. The carousel stays on the slide it shows. When that slide is removed, it shows the slide that took its place, or the new last slide when it was the last one.

## Directives

`x-h-carousel` is the root. The directives compose one component and must be nested as shown in the Examples below (the library throws at runtime when a required ancestor is missing):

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

Bind a number with `x-model` to the zero-based index of the shown slide. The model follows every move, including a slide added or removed before the shown one. Writing to it shows that slide straight away, without the slide animation, so a carousel can open at the photo a user picked. It takes precedence over `data-start`. A value past the last slide shows the last slide and is written back, and a value that is not a whole number is ignored. `x-model`'s event modifiers (`.lazy`, `.change`, `.blur`, `.enter`) are not supported and log an error, the model always updates immediately.

### Events

| Event  | Description                                                                                                                                                                                                       |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| change | Fired when the index of the active slide changes, by navigation or because slides were added, removed or moved. Not fired when `x-model` moves the carousel. The new zero-based index is in `event.detail.value`. |

### Data Slots

| Slot                  | Element                   |
| --------------------- | ------------------------- |
| `carousel`            | `x-h-carousel`            |
| `carousel-content`    | `x-h-carousel-content`    |
| `carousel-item`       | `x-h-carousel-item`       |
| `carousel-control`    | `x-h-carousel-control`    |
| `carousel-indicators` | `x-h-carousel-indicators` |

## Keyboard Handling

When the carousel region is focused, it behaves like a set of slides:

- `Left` - Go to the previous slide.
- `Right` - Go to the next slide.
- `Home` - Go to the first slide.
- `End` - Go to the last slide.

The previous/next controls and indicator dots are ordinary buttons and are reachable with `Tab`.

## Accessibility

The carousel exposes `role="region"` with `aria-roledescription="carousel"` and a default accessible name of "Carousel", which you can override with your own `aria-label` or `aria-labelledby`. Each slide is a `role="group"` with `aria-roledescription="slide"` and a default "N of M" label, and is marked `aria-hidden` while off screen. The controls get default names ("Previous slide" / "Next slide") and the generated indicator dots ("Slide N", localizable with `data-slide-label`). The indicator group is named "Choose slide" by default, which you can override the same way. The active dot carries `aria-current`. Autoplay pauses while the carousel is hovered or focused so users are not rushed. The slide animation is disabled when the user prefers reduced motion.

## Binding

Binds through Alpine `x-model`. See the Examples for the expected value shape.

## Examples

### Basic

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

Slides rendered from a list follow it as it changes. Remove the photo on screen and the carousel shows the one that took its place.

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
    <button x-h-button data-variant="outline" :disabled="photos.length < 2" @click="photos.splice(current, 1)">Remove this photo</button>
    <button x-h-button data-variant="outline" :disabled="photos.length === gallery.length" @click="photos = [...gallery]">Restore all</button>
  </div>
</div>
```

### Bound slide

With `x-model`, the page picks the slide and follows the user's moves. The buttons jump to a photo, and the controls move the pressed button.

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
