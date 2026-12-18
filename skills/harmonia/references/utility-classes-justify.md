# Justify Content

Distributes space between and around items along the main axis of a flex container and the inline axis of a grid container.

## Contents

- Class names (line 17)
- Examples (line 30)
  - Start (line 32)
  - Center (line 42)
  - End (line 52)
  - End safe (line 62)
  - Between (line 91)
  - Around (line 101)
  - Evenly (line 111)

## Class names

| Class            | Description                       |
| ---------------- | --------------------------------- |
| justify-start    | `justify-content: flex-start;`    |
| justify-center   | `justify-content: center;`        |
| justify-end      | `justify-content: flex-end;`      |
| justify-end-safe | `justify-content: safe flex-end;` |
| justify-between  | `justify-content: space-between;` |
| justify-around   | `justify-content: space-around;`  |
| justify-evenly   | `justify-content: space-evenly;`  |
| justify-stretch  | `justify-content: stretch;`       |

## Examples

### Start

```html
<div class="flex justify-start gap-2">
  <span class="bg-primary p-2 text-primary-foreground">1</span>
  <span class="bg-primary p-2 text-primary-foreground">2</span>
  <span class="bg-primary p-2 text-primary-foreground">3</span>
</div>
```

### Center

```html
<div class="flex justify-center gap-2">
  <span class="bg-primary p-2 text-primary-foreground">1</span>
  <span class="bg-primary p-2 text-primary-foreground">2</span>
  <span class="bg-primary p-2 text-primary-foreground">3</span>
</div>
```

### End

```html
<div class="flex justify-end gap-2">
  <span class="bg-primary p-2 text-primary-foreground">1</span>
  <span class="bg-primary p-2 text-primary-foreground">2</span>
  <span class="bg-primary p-2 text-primary-foreground">3</span>
</div>
```

### End safe

```html
<div class="vbox gap-2">
  <label x-h-label>End</label>
  <div class="flex justify-end gap-2 overflow-hidden">
    <span class="bg-primary px-12 py-2 text-primary-foreground">1</span>
    <span class="bg-primary px-12 py-2 text-primary-foreground">2</span>
    <span class="bg-primary px-12 py-2 text-primary-foreground">3</span>
    <span class="bg-primary px-12 py-2 text-primary-foreground">4</span>
    <span class="bg-primary px-12 py-2 text-primary-foreground">5</span>
    <span class="bg-primary px-12 py-2 text-primary-foreground">6</span>
    <span class="bg-primary px-12 py-2 text-primary-foreground">7</span>
    <span class="bg-primary px-12 py-2 text-primary-foreground">8</span>
  </div>
  <label x-h-label>End safe</label>
  <div class="flex justify-end-safe gap-2 overflow-hidden">
    <span class="bg-primary px-12 py-2 text-primary-foreground">1</span>
    <span class="bg-primary px-12 py-2 text-primary-foreground">2</span>
    <span class="bg-primary px-12 py-2 text-primary-foreground">3</span>
    <span class="bg-primary px-12 py-2 text-primary-foreground">4</span>
    <span class="bg-primary px-12 py-2 text-primary-foreground">5</span>
    <span class="bg-primary px-12 py-2 text-primary-foreground">6</span>
    <span class="bg-primary px-12 py-2 text-primary-foreground">7</span>
    <span class="bg-primary px-12 py-2 text-primary-foreground">8</span>
  </div>
</div>
```

### Between

```html
<div class="flex justify-between">
  <span class="bg-primary p-2 text-primary-foreground">1</span>
  <span class="bg-primary p-2 text-primary-foreground">2</span>
  <span class="bg-primary p-2 text-primary-foreground">3</span>
</div>
```

### Around

```html
<div class="flex justify-around">
  <span class="bg-primary p-2 text-primary-foreground">1</span>
  <span class="bg-primary p-2 text-primary-foreground">2</span>
  <span class="bg-primary p-2 text-primary-foreground">3</span>
</div>
```

### Evenly

```html
<div class="flex justify-evenly">
  <span class="bg-primary p-2 text-primary-foreground">1</span>
  <span class="bg-primary p-2 text-primary-foreground">2</span>
  <span class="bg-primary p-2 text-primary-foreground">3</span>
</div>
```

Full docs: https://www.codbex.com/harmonia/utility-classes/justify.html
