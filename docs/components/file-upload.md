# File Upload

Lets users choose one or more files for upload. It looks like a regular input with a "Browse" button on the side, like an area that files can be dropped onto, or like a single button, such as the attach button of a message box. Clicking it opens the native file picker. The input shows the chosen files as tags. A drop zone shows no tags, and a list inside it can show each file with a preview and its size, so that single files can be removed.

## Usage

Use the File Upload when a form needs the user to attach files, such as a document, an avatar image, or supporting evidence, and the selection should stay visible. Show it as a drop zone when uploading is the main task of a page or a step, such as handing in several documents, and as a single button where space is tight, as in a chat composer or a toolbar. List the chosen files when the user reviews them before sending, removes some of them, or follows their upload. For a single short text value, use a plain [Input](/components/input) instead.

## Behavior

The tags and the model always show what the input holds. Emptying it puts the placeholder back, whether that happens through a form reset or by setting the input's `value` to `''` in code, which is how the same file is offered for picking a second time.

A drop keeps the files that match `accept`, and a pick keeps the files chosen in the dialog, as a plain file input does. Both leave out files larger than `data-max-size` or past `data-max-files`, and an input without `multiple` keeps the first file. When none fits, the chosen files stay as they were.

## Accessibility

The tag group announces the chosen files as they change. A drop zone shows no tags, so announce its files with a visually hidden status line, such as "2 files chosen", as the drop zone examples do. A button with `x-h-file-upload-trigger` stands in for the hidden file input: it is the only tab stop, takes the focus the browser gives the input when a submit fails, and is disabled together with the input. Inside a [field](/components/fieldset) it is named by the field's label followed by its own text, unless it has an `aria-label` or `aria-labelledby` of its own, and described by the field's description and error. Give an icon-only trigger an `aria-label`. Dropping files needs a pointer, so a drop zone stays usable from the keyboard through its trigger, or through the file input when it has none.

In a list of files, name each remove button after its file, such as "Remove site-plan.pdf", since a screen reader user hears it out of context. A preview next to the file's name repeats it, so give the image an empty `alt`. Announce a refused file, as the limits example does with `role="alert"` on its message.

## API Reference

### Component attribute(s)

```
x-h-file-upload
x-h-file-upload-trigger
x-h-file-preview
x-h-file-size
```

`x-h-file-upload` holds an `<input type="file">`, the real form control, which is hidden and submits with the form. Place it on the same element as `x-h-input-group` for the input look, add the `dropzone` modifier for a drop zone, or put it on a plain wrapper around a trigger for a single button. A click inside it opens the picker. Outside an input group, a button, link or field other than the trigger, such as a file's remove button, does its own job instead. It can also contain:

- an `x-h-tag-group` element, into which the selected files are rendered, except in a drop zone, which shows no tags and leaves a tag group inside it, such as one in a file's row, to the page,
- an `x-h-button` with `x-h-file-upload-trigger`, which takes the place of the file input for the keyboard and for assistive technology.

`x-h-file-preview` and `x-h-file-size` show a file from the model, inside the upload or anywhere else on the page. `x-h-file-preview` on an `<img>` shows an image file, and `x-h-file-size` writes the size of a file, or of a number of bytes, in the page's language, such as "2.3 MB".

### Attributes

#### x-h-file-upload

| Attribute        | Values              | Required | Description                                                                                                                                                             |
| ---------------- | ------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| data-placeholder | string              | false    | Text the tag group shows when no file is selected (default: `"No file chosen"`).                                                                                        |
| data-selection   | `replace`, `append` | false    | What picked and dropped files do to the files already chosen on an input with `multiple` (default: `replace`). With `append`, a file that is already chosen is skipped. |
| data-max-size    | string              | false    | Largest size a chosen file may have, as a number of bytes or with a unit, `B`, `KB`, `MB`, `GB` or `TB`, such as `5MB`. 1 MB is 1,000,000 bytes.                        |
| data-max-files   | number              | false    | Most files an input with `multiple` holds.                                                                                                                              |

The `<input type="file">` keeps its native attributes - set `multiple`, `accept`, `required`, `name` and `disabled` directly on it. The tags only show the files. To remove a single file, list the files of the model with a remove button each, as in the [file list](#file-list) example.

#### x-h-file-size

| Attribute   | Values | Required | Description                                                                                |
| ----------- | ------ | -------- | ------------------------------------------------------------------------------------------ |
| data-locale | string | false    | Language the size is written in (default: the page's `lang`, then the browser's language). |

### Modifiers

#### x-h-file-upload

| Modifier | Description                                                         |
| -------- | ------------------------------------------------------------------- |
| dropzone | Draws the upload as a dashed area that takes files dropped onto it. |

### Model

`x-model` holds the chosen files as an array of `File` objects, in the order the input holds them. It follows every pick, drop, reset and clear, and writing an array to it sets the input's files, so `files = files.filter((f) => f !== file)` removes one. A write is taken as it is, without the checks of a pick or a drop, and fires no `change`. Without `x-model`, listen to the input's `change` event and read its `.files`, as with a plain file input.

### Events

| Event       | Description                                                                                                                                                                                                                                                                                                                                 |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| file-reject | Fired on the `x-h-file-upload` element for each file a pick or a drop leaves out. `event.detail.file` is the file and `event.detail.reason` is `type` (a dropped file does not match `accept`), `size` (it is larger than `data-max-size`) or `count` (it is past `data-max-files`, or past the first file on an input without `multiple`). |

### Data Slots

| Slot                     | Element                                                         |
| ------------------------ | --------------------------------------------------------------- |
| `file-upload`            | The element with `x-h-file-upload`, outside an input group      |
| `input-group-control`    | The file input, when `x-h-file-upload` is on an input group     |
| `file-upload-input`      | The file input, when `x-h-file-upload` is not on an input group |
| `file-input-placeholder` | Placeholder created by `x-h-file-upload`                        |

## Examples

### Single file

<LiveExample data-exclude="generator">

```html
<div x-h-input-group x-h-file-upload>
  <input type="file" />
  <div x-h-input-group-addon data-align="inline-start">
    <div x-h-tag-group></div>
  </div>
  <div x-h-input-group-addon data-align="inline-end">
    <button type="button" x-h-button.addon>Browse</button>
  </div>
</div>
```

</LiveExample>

### Multiple files with a custom placeholder

Limit the file types with `accept`, and add `multiple` only when several files are genuinely allowed.

<LiveExample>

```html
<div x-h-input-group x-h-file-upload data-placeholder="Select images...">
  <input type="file" multiple accept="image/*" />
  <div x-h-input-group-addon data-align="inline-start">
    <div x-h-tag-group></div>
  </div>
  <div x-h-input-group-addon data-align="inline-end">
    <button type="button" x-h-button.addon>Browse</button>
  </div>
</div>
```

</LiveExample>

### Reacting to selection

Listen to the native `change` event on the file input to react to the chosen files.

<LiveExample data-exclude="generator">

```html
<div x-h-input-group x-h-file-upload x-data>
  <input type="file" multiple @change="console.log([...$event.target.files].map((f) => f.name))" />
  <div x-h-input-group-addon data-align="inline-start">
    <div x-h-tag-group></div>
  </div>
  <div x-h-input-group-addon data-align="inline-end">
    <button type="button" x-h-button.addon>Browse</button>
  </div>
</div>
```

</LiveExample>

### Drop zone

The `dropzone` modifier draws the upload as an area that files can be dropped onto, and tints it while files are dragged over it. Dropped files go into the file input like picked ones, so they fire `change`, submit with the form and reach the model. A drop zone shows no tags, so it lists the files of its `x-model`, here with the name and size of each. A drop replaces the files already chosen. A click in the zone opens the picker, and the trigger opens it from the keyboard.

<LiveExample>

```html
<div x-h-file-upload.dropzone x-data="{ files: [] }" x-model="files">
  <input type="file" multiple accept=".pdf,.docx" />
  <svg x-h-lucide role="presentation" data-lucide="file-up" class="size-8"></svg>
  <div class="vbox gap-1">
    <span class="font-medium">Drop the signed contracts here</span>
    <span class="text-muted-foreground">PDF or Word documents</span>
  </div>
  <button type="button" x-h-button x-h-file-upload-trigger data-variant="outline" data-size="sm">Browse files</button>
  <span class="sr-only" role="status" x-text="files.length === 1 ? '1 file chosen' : files.length + ' files chosen'"></span>
  <ul x-h-list class="self-stretch text-left" x-show="files.length">
    <template x-for="file in files" :key="file">
      <li x-h-list-item>
        <span class="min-w-0 flex-1 truncate" x-text="file.name"></span>
        <span x-h-list-secondary x-h-file-size="file" class="text-sm"></span>
      </li>
    </template>
  </ul>
</div>
```

</LiveExample>

### Adding files

With `data-selection="append"`, files picked or dropped on an input with `multiple` join the ones already chosen, so photos from several folders can be gathered one folder at a time. A file that is already chosen is skipped.

<LiveExample>

```html
<div x-h-file-upload.dropzone x-data="{ files: [] }" x-model="files" data-selection="append">
  <input type="file" multiple accept="image/*" />
  <span>Drop photos of the site visit here, a batch at a time</span>
  <button type="button" x-h-button x-h-file-upload-trigger data-variant="outline" data-size="sm">Add photos</button>
  <span class="sr-only" role="status" x-text="files.length === 1 ? '1 file chosen' : files.length + ' files chosen'"></span>
  <ul x-h-list class="self-stretch text-left" x-show="files.length">
    <template x-for="file in files" :key="file">
      <li x-h-list-item>
        <span class="min-w-0 flex-1 truncate" x-text="file.name"></span>
        <span x-h-list-secondary x-h-file-size="file" class="text-sm"></span>
      </li>
    </template>
  </ul>
</div>
```

</LiveExample>

### File list

Each file's row can show a preview of an image file next to its name and size, and a remove button that writes the array without its file. A button inside the zone, such as a remove button, does not open the picker. On a page with a Content Security Policy, the previews need `blob:` in the policy's `img-src`.

<LiveExample>

```html
<div x-h-file-upload.dropzone x-data="{ files: [] }" x-model="files" data-selection="append">
  <input type="file" multiple accept="image/*,.pdf" />
  <svg x-h-lucide role="presentation" data-lucide="images" class="size-8"></svg>
  <div class="vbox gap-1">
    <span class="font-medium">Drop photos and plans of the site here</span>
    <span class="text-muted-foreground">Images or PDF documents</span>
  </div>
  <div class="hbox gap-2">
    <button type="button" x-h-button x-h-file-upload-trigger data-variant="outline" data-size="sm">Add files</button>
    <button type="button" x-h-button data-variant="transparent" data-size="sm" x-show="files.length" @click="files = []">Remove all</button>
  </div>
  <span class="sr-only" role="status" x-text="files.length === 1 ? '1 file chosen' : files.length + ' files chosen'"></span>
  <ul x-h-list class="self-stretch text-left" x-show="files.length">
    <template x-for="file in files" :key="file">
      <li x-h-list-item>
        <template x-if="file.type.startsWith('image/')">
          <img x-h-file-preview="file" alt="" class="size-10 shrink-0 rounded-lg object-cover" />
        </template>
        <template x-if="!file.type.startsWith('image/')">
          <span class="hbox size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
            <svg x-h-lucide role="presentation" data-lucide="file-text" class="size-5"></svg>
          </span>
        </template>
        <div class="vbox min-w-0 flex-1">
          <span class="truncate" x-text="file.name"></span>
          <span x-h-list-secondary x-h-file-size="file" class="text-sm"></span>
        </div>
        <button type="button" x-h-button data-variant="transparent" data-size="icon-sm" :aria-label="'Remove ' + file.name" @click="files = files.filter((f) => f !== file)">
          <svg x-h-lucide role="presentation" data-lucide="x"></svg>
        </button>
      </li>
    </template>
  </ul>
</div>
```

</LiveExample>

### Upload progress

The page sends the files itself and keeps the progress of each, here in a `Map` keyed by the file, which `x-h-progress` shows in the file's row. In this example a timer stands in for the upload, where a real page would read the upload `progress` events of an `XMLHttpRequest`. Removing a file stops its upload.

<LiveExample>

```html
<div
  x-h-file-upload.dropzone
  x-data="{
    files: [],
    progress: new Map(),
    send(file) {
      this.progress.set(file, 0);
      const timer = setInterval(() => {
        if (!this.files.includes(file)) {
          clearInterval(timer);
          this.progress.delete(file);
          return;
        }
        const sent = Math.min(100, this.progress.get(file) + 10);
        this.progress.set(file, sent);
        if (sent === 100) clearInterval(timer);
      }, 300);
    },
  }"
  x-model="files"
  data-selection="append"
  @change="files.forEach((file) => progress.has(file) || send(file))"
>
  <input type="file" multiple />
  <svg x-h-lucide role="presentation" data-lucide="cloud-upload" class="size-8"></svg>
  <span class="font-medium">Drop the files for the archive here</span>
  <button type="button" x-h-button x-h-file-upload-trigger data-variant="outline" data-size="sm">Add files</button>
  <span class="sr-only" role="status" x-text="files.length === 1 ? '1 file chosen' : files.length + ' files chosen'"></span>
  <ul x-h-list class="self-stretch text-left" x-show="files.length">
    <template x-for="file in files" :key="file">
      <li x-h-list-item>
        <span class="hbox size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
          <svg x-h-lucide role="presentation" data-lucide="file" class="size-5"></svg>
        </span>
        <div class="vbox min-w-0 flex-1 gap-1">
          <span class="truncate" x-text="file.name"></span>
          <div x-h-list-secondary class="hbox justify-between gap-2 text-sm">
            <span x-h-file-size="file"></span>
            <span class="tabular-nums" x-text="(progress.get(file) ?? 0) + '%'"></span>
          </div>
          <div x-h-progress="progress.get(file) ?? 0" :aria-label="'Sending ' + file.name"></div>
        </div>
        <button type="button" x-h-button data-variant="transparent" data-size="icon-sm" :aria-label="'Remove ' + file.name" @click="files = files.filter((f) => f !== file)">
          <svg x-h-lucide role="presentation" data-lucide="x"></svg>
        </button>
      </li>
    </template>
  </ul>
</div>
```

</LiveExample>

### Size and file limits

`data-max-size` and `data-max-files` limit the files a pick or a drop keeps, and the upload fires `file-reject` for each file it leaves out, with the reason. Here each refused file is listed with a message of its own until it is dismissed.

<LiveExample>

```html
<div
  x-h-file-upload.dropzone
  x-data="{
    files: [],
    refused: [],
    messages: {
      type: 'Only PNG and JPEG photos can be added.',
      size: 'This photo is larger than 5 MB.',
      count: 'The listing takes 3 photos at most.',
    },
  }"
  x-model="files"
  data-selection="append"
  data-max-size="5MB"
  data-max-files="3"
  @file-reject="refused.push($event.detail)"
>
  <input type="file" multiple accept="image/png,image/jpeg" />
  <svg x-h-lucide role="presentation" data-lucide="image-up" class="size-8"></svg>
  <div class="vbox gap-1">
    <span class="font-medium">Drop up to 3 photos for the listing</span>
    <span class="text-muted-foreground">PNG or JPEG, up to 5 MB each</span>
  </div>
  <button type="button" x-h-button x-h-file-upload-trigger data-variant="outline" data-size="sm">Choose photos</button>
  <span class="sr-only" role="status" x-text="files.length === 1 ? '1 file chosen' : files.length + ' files chosen'"></span>
  <ul x-h-list class="self-stretch text-left" x-show="files.length">
    <template x-for="file in files" :key="file">
      <li x-h-list-item>
        <img x-h-file-preview="file" alt="" class="size-10 shrink-0 rounded-lg object-cover" />
        <div class="vbox min-w-0 flex-1">
          <span class="truncate" x-text="file.name"></span>
          <span x-h-list-secondary x-h-file-size="file" class="text-sm"></span>
        </div>
        <button type="button" x-h-button data-variant="transparent" data-size="icon-sm" :aria-label="'Remove ' + file.name" @click="files = files.filter((f) => f !== file)">
          <svg x-h-lucide role="presentation" data-lucide="x"></svg>
        </button>
      </li>
    </template>
  </ul>
  <ul x-h-list class="self-stretch text-left" x-show="refused.length">
    <template x-for="item in refused" :key="item">
      <li x-h-list-item>
        <span class="hbox size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-negative">
          <svg x-h-lucide role="presentation" data-lucide="circle-alert" class="size-5"></svg>
        </span>
        <div class="vbox min-w-0 flex-1">
          <span class="truncate" x-text="item.file.name"></span>
          <span class="text-sm text-negative" role="alert" x-text="messages[item.reason]"></span>
        </div>
        <button type="button" x-h-button data-variant="transparent" data-size="icon-sm" :aria-label="'Dismiss ' + item.file.name" @click="refused = refused.filter((r) => r !== item)">
          <svg x-h-lucide role="presentation" data-lucide="x"></svg>
        </button>
      </li>
    </template>
  </ul>
</div>
```

</LiveExample>

### Attach button

On a plain wrapper around a trigger, the upload is a single button, here the attach button of a message box. Without a tag group, read the chosen files in the input's `change` event and show them where the layout needs them.

<LiveExample>

```html
<div x-h-input-group x-data="{ files: [] }">
  <textarea x-h-textarea.group placeholder="Reply to the thread..."></textarea>
  <div x-h-input-group-addon data-align="block-end">
    <div x-h-file-upload>
      <input type="file" multiple @change="files = [...$event.target.files].map((f) => f.name)" />
      <button type="button" x-h-button.addon x-h-file-upload-trigger data-size="icon-sm" data-variant="transparent" aria-label="Attach files">
        <svg x-h-lucide role="presentation" data-lucide="paperclip"></svg>
      </button>
    </div>
    <span class="min-w-0 truncate" x-text="files.join(', ')"></span>
    <button type="button" x-h-button.addon data-size="icon-sm" data-variant="primary" class="ml-auto rounded-full" aria-label="Send">
      <svg x-h-lucide role="presentation" data-lucide="send"></svg>
    </button>
  </div>
</div>
```

</LiveExample>

### Invalid

Reacts to the native invalid state or to the `aria-invalid` attribute.

<LiveExample>

```html
<div x-h-input-group x-h-file-upload>
  <input type="file" aria-invalid="true" />
  <div x-h-input-group-addon data-align="inline-start">
    <div x-h-tag-group></div>
  </div>
  <div x-h-input-group-addon data-align="inline-end">
    <button type="button" x-h-button.addon>Browse</button>
  </div>
</div>
```

</LiveExample>

### Disabled

Set the native `disabled` attribute on the file input to disable the whole control.

<LiveExample>

```html
<div x-h-input-group x-h-file-upload>
  <input type="file" disabled />
  <div x-h-input-group-addon data-align="inline-start">
    <div x-h-tag-group></div>
  </div>
  <div x-h-input-group-addon data-align="inline-end">
    <button type="button" x-h-button.addon>Browse</button>
  </div>
</div>
```

</LiveExample>
