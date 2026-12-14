# Accessibility

Read this before working with an `id`, a label, an `aria-*` attribute, or an `<svg>` or `<img>` the consumer wrote.

## Author attributes

- **Author attributes.** Keep an author's attribute only when it has several meaningful values to choose from (`aria-label`, `role`, `id`). An `id` on an element the author wrote is never replaced, a bound one included. Give such an element its id through `followId` (`src/common/follow-id.js`), which keeps the author's id, follows a later change and falls back to a generated one, and write the attribute that points at it (`aria-controls`, ...) in an effect. A value the component's semantics fix is set unconditionally (a decorative icon's `aria-hidden="true"`, a toggle trigger's `type="button"`). Never add `aria-hidden` or `alt` to an `<svg>` or `<img>` the consumer authored. Labelling it is the author's call (`h-icon` throws rather than fixing it).

## Labels

- **Never read `input.labels`.** Firefox keeps returning the list it had before a label's `for` or the input's `id` changed, until some node is added or removed. WebKit does the same after an `id` changed, until it discards the list, so there the wrong result comes and goes. Every read also makes the browser walk the whole tree. Ask each label for its `control`, which is current in every engine. `followLabels` (`src/common/stand-in.js`) follows the labels of a hidden input that way, and the time picker's `nameDialog` reads them once per open. The unit test of a component that reads labels asserts that the `labels` getter is never called. An e2e test for a bound `for` or `id` changes nothing but that attribute, since a node added or removed in the same step hides the stale list, and Firefox is the engine that shows it every time.
