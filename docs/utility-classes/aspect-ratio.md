# Aspect Ratio

Sets the ratio of an element's width to its height, so the element keeps its shape at any size.

## Class names

| Class         | Description             |
| ------------- | ----------------------- |
| aspect-square | `aspect-ratio: 1 / 1;`  |
| aspect-video  | `aspect-ratio: 16 / 9;` |
| aspect-3/2    | `aspect-ratio: 3 / 2;`  |

## Examples

### Square

On an image, pair the ratio with `object-cover`, so the photo is cropped to the box instead of stretched (see [Images](/utility-classes/images)).

<LiveExample>

```html
<img src="/harmonia/photos/ignartonosbg-foxtail-grass.jpg" alt="Foxtail grass" class="aspect-square w-1/3 rounded-md object-cover" />
```

</LiveExample>

### Video

<LiveExample>

```html
<img src="/harmonia/photos/ignartonosbg-mountains.jpg" alt="Hills in the morning mist" class="aspect-video w-1/2 rounded-md object-cover" />
```

</LiveExample>

### 3/2

<LiveExample>

```html
<img src="/harmonia/photos/ignartonosbg-fences.jpg" alt="Fences in a field" class="aspect-3/2 w-1/2 rounded-md object-cover" />
```

</LiveExample>

<!-- skill:ignore -->

::: info
Photos by ignartonosbg via Pixabay.
:::

<!-- /skill:ignore -->

### Width from height

When only the height is set, the width follows from the ratio.

<LiveExample>

```html
<div class="flex h-12 items-center gap-3">
  <div class="aspect-square h-full rounded-md bg-primary"></div>
  <span>The square takes its width from the row's height.</span>
</div>
```

</LiveExample>
