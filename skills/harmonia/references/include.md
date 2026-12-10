# Include

The include directive makes it easy to fetch and insert an external HTML fragment inside an element. The request is restricted to the same domain, protocol and port as the application.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Usage

Use it to compose a page from smaller same-origin HTML fragments, for example reusable headers, footers, or partial views loaded on demand.

> **Warning:**
>
> - Only use on trusted content and never on dynamic/user-provided content!<br />
> - Dynamically rendering HTML from third parties can easily lead to XSS vulnerabilities.<br />
> - Executing untrusted JavaScript code poses significant security risks and should be strictly avoided.
>

## Behavior

The directive executes before any binding. Scripts in the fragment are ignored unless `data-js` is set to `true`. When the path changes, the element is emptied and the new fragment is loaded, and a fragment still loading for the previous path is dropped. An HTTP error, such as a missing file, is logged in the console.

## Directive

- `x-h-include`

## API

### Arguments

| Attribute | Type   | Required | Description                         |
| --------- | ------ | -------- | ----------------------------------- |
| `self`    | string | true     | Relative path to the HTML fragment. |

### Attributes

| Attribute | Type    | Required | Description                                                                                                                                     |
| --------- | ------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| data-js   | boolean | false    | By default, the directive does not execute any JavaScript code.<br />If the fragment includes a script that should execute, set this to `true`. |

### Modifiers

| Modifier  | Description           |
| --------- | --------------------- |
| <s>js</s> | Replaced by `data-js` |

### Events

| Event             | Bubbles | Detail                   | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ----------------- | ------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fragment:loaded` | No      | `{ url }`                | Dispatched on the element after the fragment is inserted into the DOM and Alpine has initialized the new tree.                                                                                                                                                                                                                                                                                                                                                                                                       |
| `fragment:error`  | No      | `{ url, status, error }` | Dispatched on the element when the request fails, the server answers with a status other than 200, a script file of a `data-js` fragment fails to load, or a directive in the fragment throws while Alpine initializes it. `status` is the HTTP status of an answer other than 200 and `undefined` in every other case. `error` is the `Response` of such an answer, the `error` event of the script file, or otherwise the error itself. Leaving, reloading or stopping the page during a load can dispatch it too. |

## Examples

```html
<div x-h-include="'/harmonia/components/include/fragment.html'"></div>
```

### Reacting after load

Because `fragment:loaded` does not bubble, attach the listener directly to the element:

```html
<div x-h-include="'/harmonia/components/include/fragment.html'" @fragment:loaded="onFragmentLoaded($event.detail.url)"></div>
```

Or in plain JavaScript:

```js
const el = document.querySelector('#my-include');
el.addEventListener('fragment:loaded', (e) => {
  console.log('Loaded:', e.detail.url);
});
```

### Handling a failed load

`fragment:error` does not bubble either, so attach the listener directly to the element. `$event.detail.status` holds the HTTP status code of an answer other than 200, and is `undefined` for every other failure:

```html
<div x-h-include="'/harmonia/components/include/missing.html'" @fragment:error="onFragmentError($event.detail.url, $event.detail.status)"></div>
```

Or in plain JavaScript:

```js
const el = document.querySelector('#my-include');
el.addEventListener('fragment:error', (e) => {
  console.log('Failed:', e.detail.url, e.detail.status);
});
```

Full docs: https://www.codbex.com/harmonia/utilities/include.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
