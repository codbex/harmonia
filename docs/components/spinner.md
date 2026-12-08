# Spinner

A visual indicator that signals an ongoing operation or process. Unlike a progress bar, the spinner does not convey the completion status, only that work is in progress.

## Usage

Use spinners to indicate loading, processing, or other indefinite tasks where the duration is unknown. Avoid using spinners for very short operations, as brief displays can be distracting or unnecessary. Pair with text or context when needed to clarify what is loading.

## API Reference

### Component attribute(s)

```
x-h-spinner
```

### Attributes

#### x-h-spinner

| Attribute    | Type         | Required | Description                                                                                                                                                 |
| ------------ | ------------ | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| data-variant | `foreground` | false    | Draws the spinner in the color of the text around it instead of the primary color. Inside a button the spinner keeps the color of the button's own variant. |

### Data Slots

| Slot      | Element       |
| --------- | ------------- |
| `spinner` | `x-h-spinner` |

## Examples

<LiveExample data-class="flex flex-col items-center gap-4">

```html
<span x-h-spinner></span>
<span x-h-spinner class="size-8"></span>
<span x-h-spinner class="size-12"></span>
```

</LiveExample>

### Text color

With `data-variant="foreground"` the spinner takes the color of the text around it, so it stays visible on a colored background.

<LiveExample>

```html
<div class="flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground">
  <span x-h-spinner data-variant="foreground" aria-hidden="true"></span>
  <span>Syncing your changes</span>
</div>
```

</LiveExample>
