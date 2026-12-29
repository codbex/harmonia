# Changelog

## v3.11.0

A feature release that adds `x-h-scroll-area`, a directive for content of your own that scrolls and that the keyboard can reach in every browser. The Card's header and content can now be written as a link or a button, which makes that part of the card clickable.

It also fixes keyboard access to the scroll areas the library adds itself. The table container, the dialog content, the expansion panel content, the sidebar content, the popover and `code` text can now be reached with `Tab` in every browser while they scroll, so each adds a tab stop to a page where it scrolls. The Expansion Panel also keeps `Tab` out of a collapsed panel and follows a bound variable that the page changes. A card footer keeps its distance from the header while the content between them is hidden. A pagination link to another page no longer carries `aria-current="false"`. A key pressed right after the one that opens a picker popup or a select list is no longer lost. `Enter` on a time picker's input opens the popup and no longer also submits the form around it. A carousel's autoplay stays paused for as long as the carousel is hovered or focused, and `x-h-focus` no longer misses an element that `x-show` shows. A chart is drawn in the frame that shows its new size, and one that is removed right after a resize leaves no listener behind. A calendar and an `x-h-focus` element that are removed in a background tab no longer stay in memory until the tab is shown again. An element whose `x-h-focus` value the page sets back to `false` while it initializes no longer takes focus. A calendar and a slot picker are drawn once, no longer twice, when the page switches language. There are no breaking changes.

### Agent Skill

- **New: a rule to scroll content of your own with `x-h-scroll-area`.** It is in the Scroll Area reference, and the examples in the other references that scrolled through an `overflow-*` class of their own now use the directive.
- **New: a rule to put a border between a clickable card header or content and the parts beside it.** It is in the Card reference.
- **New: a rule to put a scroll area on the card content, not inside it.** It is in the Agent Guidelines reference.
- **New: a rule to leave the corners at a component's edge to the component.** It is in the Agent Guidelines reference.

### Breadcrumb

- **Fixed: every breadcrumb without a variant slowed down the loading of its page a little.** It fades its edges and had the same cost as `x-h-fade`. Its fade is now checked together with all others.

### Calendar

- **Fixed: a calendar removed in a background tab stayed in memory until the tab was shown again.** A week or day view finishes its layout in the next frame, and a browser runs no frames in a background tab. A calendar that was drawn and removed there was kept until the tab came back, and every drawing made there left one more step waiting for that moment. One step now waits at a time, and none once the calendar is removed.
- **Fixed: a language switch drew the calendar twice.** When the page's language and a label of the view changed together, as on a page that binds the labels to translations and lets `<html lang>` or `locale` follow the language, the calendar built its view twice in a row. It now builds it once.

### Card

- **New: a header and a content written as a link or a button are clickable.** `x-h-card-header` and `x-h-card-content` on an `<a>` or a `<button>` show the pointer, a hover color, a pressed color and a focus ring along their inside edge. `aria-pressed="true"` or `aria-current` on the part keeps it in the pressed color. An `x-h-card-description` and an `x-h-text.muted` inside take the color of the title while the part is hovered, pressed or selected. A clickable part throws an error when it contains another button, link or form control.
- **Fixed: a footer sat directly under the header while the content between them was hidden.** With the content hidden by `x-show` or the `hidden` attribute, the 16px between the header and the footer were lost. A footer under a hidden header kept 16px above it, where a footer on its own has 24px. Both now get the padding they have when the part is removed.
- **Fixed: a flush content kept the default corners on a card whose corners the page changed.** On a card with `rounded-none`, a table or a list in it was still clipped to round corners, and on a card more rounded than the default what it held reached past the card's curve. The content element now takes the corners of the card, whatever they are.

### Carousel

- **Fixed: autoplay could start again while the carousel was still hovered or focused.** With focus inside, a pointer that moved over the carousel and away started it again, and so did focus that left while the pointer was still over it. Autoplay now waits until the carousel is neither hovered nor focused, so after a click on one of its controls it stays stopped until focus leaves the carousel.
- **Fixed: focus inside a web component in a slide fell to the page when the slide moved away.** When the page moved the carousel through `x-model` away from a slide whose web component held focus, focus was lost. It now moves to the carousel, as it does from any other control in a slide.

### Chart

- **Fixed: a chart was drawn one frame after its size changed.** While its container changed size the chart showed the drawing for its previous size, in every second frame of a window resize and in every frame of a split drag, and a chart that was shown after being hidden was painted empty first. It is now drawn in the frame that paints the new size.
- **Fixed: a chart removed right after it was resized left a listener behind.** A chart that the page removed right after its size changed, as when a window is dragged across a breakpoint that removes the chart, drew itself once more and left a listener on the document. Each such removal left one more.

### Code Block

- **Fixed: in WebKit-based browsers a block whose content fits could be a tab stop while the page was zoomed.** Between 110% and 175% zoom the browser reports one pixel of scroll room for content that fits, and the block took that for scrolling. A block is now a tab stop only with more than one pixel to scroll.

### Date Picker

- **Fixed: a key pressed right after the popup opened could be lost.** The popup took focus a moment after it opened. An `Esc` pressed in that moment left it open, and a second `Enter` closed it and left focus on the page. Focus now moves into the popup in the step that opens it.

### Date Time Picker

- **Fixed: a key pressed right after the popup opened could be lost.** The popup took focus a moment after it opened. An `Esc` pressed in that moment left it open, and a second `Enter` closed it and left focus on the page. Focus now moves into the popup in the step that opens it.

### Dialog

- **Fixed: the content of a dialog that scrolls could not always be reached with `Tab`, and could keep `Tab` from the footer.** With a control before the content, `Tab` in Chromium-based browsers and Firefox went back and forth between that control and the content and never reached the footer. Without one, and always in WebKit-based browsers, the content could not be scrolled from the keyboard. `x-h-dialog-content` is now a tab stop while it scrolls. It draws a focus ring and is announced as a group, named by an `aria-label` on it. A dialog still never opens with focus on it.

### Expansion Panel

- **Fixed: `Tab` reached the controls inside a collapsed panel.** The content of a collapsed panel was clipped away but stayed in the tab order and in the accessibility tree, and Firefox also stopped on the content itself. It is now `inert` while its panel is collapsed, and focus inside a panel that collapses moves to the panel's button.
- **Fixed: a panel did not follow a bound variable that the page changed.** The panel changed on screen, but the variable was set back to its old value, `aria-expanded` kept the old state and the next click on the header did nothing. The item now follows the variable, and writes it only when its button is used.
- **Fixed: content that scrolls could not always be reached with `Tab`.** In WebKit-based browsers it was never a tab stop, and in Chromium-based ones `Tab` skipped it when it held a control. `x-h-exp-panel-content` is now a tab stop while its panel is expanded and it scrolls, and it draws a focus ring.
- **Fixed: an item bound to a value that is not a boolean wrote that value into `aria-expanded`.** An item bound to a count of 3 gave its button `aria-expanded="3"`, and its chevron did not turn. The button now gets `true` or `false`.

### Fade

- **New: the faded edges keep clear of the focus ring of the area they are on.** An `x-h-scroll-area`, an `x-h-dialog-content` and an `x-h-sidebar-content` draw their focus ring along their inside edge. While one of them shows it, an `x-h-fade` on it starts just inside the ring, so the ring is not painted over.
- **Fixed: every faded area slowed down the loading of its page a little, also one that was not shown.** Each `x-h-fade` made the browser work out the styles of the page twice and its layout once as it was added, inside a closed dialog too. A page with 50 faded areas did about 100 style passes and 50 layouts more than it needed. All fades of a page are now checked together, once per frame. A fade is set up in the first frame after its element is added, and no longer at that very moment.

### Focus

- **Fixed: an element shown by `x-show` could miss focus.** When the `x-show` expression read a second value and that value had changed on its own, `x-h-focus` asked for focus before the element was shown, and focus stayed where it was. Focus now moves once the element is shown.
- **Fixed: an element removed in a background tab could stay in memory until the tab was shown again.** `x-h-focus` moves focus in the next frame, and a browser runs no frames in a background tab. An element that was asked to take focus there and was then removed was kept until the tab came back. The request now ends with the element.
- **Fixed: an element could take focus although its value was `false` again.** When a value started as `true` and the page set it to `false` while it initialized, `x-h-focus` could still move focus to the element. When the value is `false` again by the time focus would move, focus now stays where it is.

### Month Picker

- **Fixed: a key pressed right after the popup opened could be lost.** The popup took focus a moment after it opened. An `Esc` pressed in that moment left it open, and a second `Enter` closed it and left focus on the page. Focus now moves into the popup in the step that opens it.

### Pagination

- **Changed: a link to another page no longer carries `aria-current="false"`.** It has no `aria-current`, like the links and buttons of the other components that mark the current one. Screen readers announce it the same way.

### Popover

- **Fixed: a popover whose content scrolls could not be scrolled from the keyboard.** Focus stays on the trigger when a popover opens, `Tab` skipped the popover and the arrow keys did nothing. `x-h-popover` is now a tab stop while it scrolls, right after its trigger, and draws a focus ring along its inside edge. A popover whose content fits is no tab stop, and neither is one that does not scroll because of the `no-scroll` modifier or an `overflow-` class of its own.
- **Fixed: a popover trigger removed in the step that opened its popover left a listener behind.** A trigger that the page removed in the same step as the click on it left a click listener on the document for good. Each such removal left one more.

### Scroll Area

- **New: `x-h-scroll-area` makes an element scroll the content in it.** It scrolls in whichever direction the content overflows, or only in the one `data-orientation` names. The area is a tab stop while it scrolls, in every browser and also inside a dialog or a sheet, where focus never starts on it. It draws a focus ring along its inside edge, and on a `div` it is announced as a group, named by an `aria-label` or `aria-labelledby` on it. It sets no `data-slot`, so it can go on a card content, which keeps its own slot and gives the focus ring the corners of the card.

### Select

- **Fixed: a key pressed right after `Space` opened the list could be lost.** `Space` on the trigger opened the list a moment after the key, where `Enter` opens it at once. An `Esc`, an arrow key or a letter pressed in that moment went to the closed select. `Space` now opens the list at once.

### Sidebar

- **Fixed: `Tab` could not get past sidebar content that scrolls in a sheet in Firefox.** With a control in the sidebar header, `Tab` went back and forth between that control and the content and never reached the menu. In WebKit-based browsers a content without controls could not be scrolled from the keyboard. `x-h-sidebar-content` is now a tab stop while it scrolls, in every browser and ahead of its menu. It draws a focus ring and is announced as a group, named by an `aria-label` on it. A sheet still opens with focus on the sidebar's current item or first control.

### Slot Picker

- **Fixed: in WebKit-based browsers a day grid that fits could be a tab stop while the page was zoomed.** Between 110% and 175% zoom the browser reports one pixel of scroll room for content that fits, and the grid took that for scrolling. The grid is now a tab stop only with more than one pixel to scroll.
- **Fixed: a key pressed right after the calendar popup opened could be lost.** The popup took focus a moment after it opened. An `Esc` pressed in that moment left it open, and a second `Enter` closed it and left focus on the page. Focus now moves into the popup in the step that opens it.
- **Fixed: a language switch drew the slot picker twice.** When the page's language and a label changed together, as on a page that binds the labels to translations and lets `<html lang>` or `locale` follow the language, the slot picker built its day columns twice in a row. It now builds them once.

### Table

- **Fixed: a table container that scrolls could not always be reached with `Tab`.** In WebKit-based browsers it was never a tab stop, and in Chromium-based ones `Tab` skipped it when the table held a control. `x-h-table-container`, with or without the `scroll` modifier, is now a tab stop while it scrolls. It draws a focus ring and is announced as a group, named by an `aria-label` or `aria-labelledby` on the container.

### Text

- **Fixed: `code` text with a line too long to fit could not be scrolled from the keyboard in WebKit-based browsers.** `x-h-text.code` is now a tab stop while it scrolls, in every browser, and draws a focus ring in place of the browser's outline.

### Tile

- **Fixed: a tile written as a button showed no hover color and no pointer, and centered its description where the tile was wider than its text.** `x-h-tile` on a `<button>` now lights up under the pointer and starts its text as a link tile does.
- **Fixed: the description of a tile written as a link was hard to read while the tile was hovered.** On the hover color its muted text stood 4.1 to 1 in the light theme and 3.8 to 1 in the dark one. `x-h-tile-description` and `x-h-text.muted` in a tile written as a link or a button now take the color of the title while the tile is hovered.
- **Fixed: a disabled tile looked and reacted like an enabled one.** `x-h-tile` on a `disabled` button, or on a link or a button with `aria-disabled="true"`, is now dimmed and does not react to the pointer.

### Time Picker

- **Fixed: a key pressed right after the popup opened could be lost.** The popup took focus a moment after it opened. An `Esc` pressed in that moment left it open, and a second `Enter` closed it and left focus on the page. Focus now moves into the popup in the step that opens it.
- **Fixed: `Enter` on the input could also submit the form around it.** The key opened the popup and was left to the browser as well, and Firefox and WebKit-based browsers went on to submit the form. The key now only opens the popup. On a read-only input, which opens no popup, it is still left to the browser.
- **Fixed: `Enter` on the "Now" button closed the popup without setting the time.** In Chromium-based and WebKit-based browsers the key closed the popup before the button was pressed. It now presses the button, as `Space` does.

### Week Picker

- **Fixed: a key pressed right after the popup opened could be lost.** The popup took focus a moment after it opened. An `Esc` pressed in that moment left it open, and a second `Enter` closed it and left focus on the page. Focus now moves into the popup in the step that opens it.

### New utility classes

- **`rounded-[inherit]` and its side forms, such as `rounded-t-[inherit]` and `rounded-bl-[inherit]`,** take the radius of the parent element, so a child that reaches the parent's edge follows its corners.

### Documentation

- **The List and Notifications pages say how to filter a long list.** They say to filter the array that `x-for` iterates, since hiding most rows of a long list with `x-show`, the `hidden` attribute or an `x-if` per row is slow in Firefox.

## v3.10.0

A feature release for the Table and the Tooltip. A pinned table column can now be limited to wide tables, the corner of a scrolling table stays with its row headers, and a truncated tooltip trigger can show its own text. The Calendar and the Slot Picker now draw the focus ring of their scrolling grid inside their edges. The agent skill's rule to place the calendar flush with its box now covers the Slot Picker as well, and a new rule places a table that is alone in its box flush with the box. There are no breaking changes.

### Agent Skill

- **Fixed: the rule to place the calendar flush with its box left out the slot picker.** The rule now names both, says how either one fills the height left in a column, and is in the Agent Guidelines reference.
- **New: a rule to place a table that is alone in its box flush with the box.** It is in the Table reference, and the examples of the rule to give a table in a padded box a border now show the table beside other content.

### Calendar

- **Fixed: the focus ring of the week and day views' time grid was hidden when the calendar sat at the edge of a scroll container or the page.** It is now drawn along the inside edge of the calendar.

### Slot Picker

- **Fixed: the focus ring of the day grid was hidden when the picker sat at the edge of a scroll container or the page.** It is now drawn along the inside edge of the picker.

### Table

- **New: a pinned cell can be limited to wide tables.** `data-sticky-from` on `x-h-table-cell` and `x-h-table-head` takes a size from `xs` (20rem) to `3xl` (48rem) and unpins the cell while its `x-h-table-container` is narrower than that size, so a wide pinned column no longer covers a narrow table. An unknown value, or a cell outside an `x-h-table-container`, logs a console warning.
- **Fixed: the corner of a scrolling table scrolled away from its row headers.** In an `x-h-table-container.scroll` whose body has row headers, the first cell of the top header row and a row header in the footer now stay at the start edge with them.

### Tooltip

- **New: a truncated tooltip trigger can show its own text.** With the `auto` modifier, `x-h-tooltip-trigger.truncated` shows its text in a tooltip of its own, so it needs no `x-h-tooltip` and can be a table cell. `auto` without `truncated`, or followed by an `x-h-tooltip`, throws an error.
- **Changed: a tooltip trigger without an `id` no longer gets a generated one.**
- **Fixed: triggers with the `truncated` modifier slowed down pages that replace many of them, such as a table that turns its pages.** Measuring their text no longer slows down every later removal of elements.

### New utility classes

- **`z-30` and `z-40`** join the shipped z-index utilities, between `z-20` and `z-50`.

### Dependencies

- Bumped `@floating-ui/dom` to `^1.8.1`.

## v3.9.0

A feature release for the i18next plugin, the Slot Picker and the agent skill, with fixes for several components.

The i18next plugin can be loaded after the page has started, translates in Alpine stores and plain scripts, and shows default texts before i18next is ready. A page can refuse or follow a language switched in another tab, and can have dates, times and numbers follow the language. Slot Picker slots take icons above and below their text and a badge on a corner. Tooltips in tables are no longer hidden or cut off, and they follow their trigger while it scrolls. The title of an Expansion Panel and the label of a Select option can now be written inside them. Pages that replace Alpine's `x-` prefix now work with the Month Picker, the Week Picker, the Date Time Picker, the Popover and the Lucide plugin. The agent skill gains rules for coding agents and a script that checks the markup, and it now applies to pages that load Harmonia from a CDN or a WebJar.

Thirteen parts, such as the Accordion header and the Select option, now throw an error when `x-text` or a similar directive replaces their content. This is not a breaking change, since mixing those directives resulted in a broken component anyway. There are no breaking changes.

### Accordion

- **Fixed: a header with `x-text` on its own element lost its button, and nothing reported it.** `x-text` sets the text content of its element, which replaces the button that opens and closes the item, so the item could no longer be reached with the keyboard. `x-h-accordion-trigger` now throws an error for `x-text`, `x-html`, `x-h-translate`, `x-h-date-format` or `x-h-include` on its element.

### Activity

- **Fixed: a trigger with `x-text` on its own element lost its chevron, and nothing reported it.** `x-text` sets the text content of its element, which replaces the chevron. `x-h-activity-trigger` now throws an error for `x-text`, `x-html`, `x-h-translate`, `x-h-date-format` or `x-h-include` on its element.

### Agent Skill

- **New: rules for coding agents.** `SKILL.md` lists the rules that agents often break, such as keeping a button label to one or two words and placing a docked toolbar flush with its box. The Button, Calendar, Dialog, Expansion Panel, Table, Tabs and Toolbar references carry notes of their own, and a new Agent Guidelines reference holds the rules that are not tied to one component.
- **New: a contents list at the top of long references.** A reference longer than 100 lines opens with a list of its sections and examples, with the line each starts on, so an agent that reads only the start of the file still sees every example.
- **New: a workflow and a check script.** `SKILL.md` lists the steps of a task, from finding the Harmonia version the project uses to checking the finished page. The skill ships `scripts/check-markup.cjs`, a dependency-free script that lists the classes Harmonia does not ship and the project does not define, and misspelled `x-h-*` directives, also with another Alpine prefix. It reports only what it is sure of. It skips the class check in a project that compiles its own classes with `harmonia-extend.css`, and it names a remote stylesheet it could not read. The workflow has the agent run it before it finishes.
- **New: every class and every directive on a line of its own.** `references/utility-classes.txt` lists every class Harmonia ships, each `!` and breakpoint form spelled out, and `references/directives.txt` every directive with the reference that documents it.
- **New: notes that tell similar components apart.** `SKILL.md` lists the sentences of the references that point to another component, such as a Popover in place of a Tooltip for content with links or buttons.
- **Changed: the skill applies to any page that loads Harmonia.** Its description named only projects that depend on the npm package, so an agent could leave it unused on a page that loads Harmonia from a CDN or a WebJar, or for a request that does not name Harmonia.
- **Changed: `SKILL.md` indexes the reference of each class family.** Only the utility-class reference linked them before.
- **Fixed: the utility-class whitelist left out six classes the docs and their example applications use.** `hover:underline`, `outline-ring/50`, `outline-hidden`, `bg-input-inner`, `border-input` and `shadow-input` were in `harmonia.css` but not in the safelist, so the skill told agents they do not exist.
- **Fixed: the Claude Code plugin installed the whole Harmonia repository, and its contributor notes loaded as six subagents.** The notes for people who work on Harmonia showed up in every session as the agents `accessibility`, `components`, `docs`, `e2e`, `styling` and `versioning` of the `harmonia` plugin. The plugin now holds only the skill.

### Breadcrumb

- **Fixed: an item with `x-text` on its own element lost its separator, and nothing reported it.** `x-text` sets the text content of its element, which replaces the separator. `x-h-breadcrumb-item` now throws an error for `x-text`, `x-html`, `x-h-translate`, `x-h-date-format` or `x-h-include` on its element. The first item, which shows no separator, looked right written this way and throws now as well.

### Custom Alpine prefix

A page can replace Alpine's `x-` prefix with `Alpine.prefix()`, and some parts of Harmonia still assumed `x-`.

- **Fixed: the Month Picker, the Week Picker and the Date Time Picker failed with another prefix or a modified `x-model`.** They read their model from an attribute named exactly `x-model`, so `data-x-model` or `x-model.fill` threw an error when the page started, and Alpine stopped setting up the rest of the page.
- **Fixed: with another prefix, a Popover trigger's own click handler was not recognized.** The popover then still closed on a click outside it, as it does for a trigger without a handler.
- **Fixed: with another prefix, the Lucide plugin lost the directives on an `<i>` placeholder.** It recognized them by `x-`, so a directive written with the page's prefix was dropped silently when the icon replaced the placeholder, and an attribute that started with `x-` threw an error.
- **Fixed: error messages named directives with `x-`.** The messages of the Date Picker, the Date Time Picker, the Floating Action Button, the Inline Calendar, the Menubar, the Month Picker, the Navigation Menu, the Week Picker, `x-h-date-format` and the i18next and Lucide plugins now name them as the page wrote them, and the chart export's message no longer names a directive.

### Expansion Panel

- **New: the title can be written inside the header.** A page rendered on the server can then carry it in its markup.
- **Fixed: a header with `x-text` on its own element lost its button, and nothing reported it.** `x-text` sets the text content of its element, which replaces the button that opens and closes the panel, so the panel could no longer be reached with the keyboard. `x-h-exp-panel-trigger` now throws an error for `x-text`, `x-html`, `x-h-translate`, `x-h-date-format` or `x-h-include` on its element.

### i18next

The new functions are on `Harmonia.plugins.i18next` and on the `I18next` export.

- **New: `$t` takes a default text as its second argument.** The options after the default text now reach i18next. They were dropped before, so the translation's `{{name}}` placeholders stayed as written.
- **New: `$t` shows its default text until i18next has initialized.** It returned the key before, also when a default text was given.
- **New: i18next can be loaded after the page has started.** `attach` hands the library to the plugin. Every `x-h-translate` and `$t` rendered before it is translated once i18next has initialized.
- **New: `setLibraryOptional`, for a page that may run without i18next.** The plugin then reports a missing i18next only for a translation that shows its key, once per key.
- **New: `t` and `i18n`, for Alpine stores and plain scripts.** They do what the `$t` and `$i18n` magics do. Before, a store had to call `i18next.t` itself, and its text stayed in the old language after a switch.
- **New: language guards, for a page that keeps control of its language.** `addLanguageGuard` and `removeLanguageGuard` let a page refuse a stored language or one switched in another tab or iframe. Before, it could neither refuse such a language nor learn of it.
- **New: language listeners.** `addLanguageListener` and `removeLanguageListener` register a callback that runs after every change of the page's language.
- **New: a warning for a language the page does not offer.** When a stored language, or one switched in another tab or iframe, is not among the page's `supportedLngs`, the plugin logs a warning once for that language, since i18next switches to its fallback language without reporting it.
- **New: `setDocumentLanguage`, so dates, times and numbers follow the language.** The plugin then keeps `<html lang>` in step with the language of i18next. Before, a switch through `$i18n.changeLanguage` left `<html lang>` unchanged, and with it the dates, times and numbers of components without a `locale`.
- **Fixed: the fallback of `x-h-translate` showed its `{{name}}` placeholders as written until `init()`.** Placeholders are now filled, formats applied and the plural form chosen, as in the default text of `$t`.
- **Fixed: without i18next on the page, `x-h-translate` left its element as written, also after i18next had been loaded.** It now shows its fallback, or its key when it has none, and translates once i18next is attached.
- **Fixed: with i18next 26.7 or later, every translation was empty until `init()`.** From that version on, i18next answers an empty text before `init()`, which replaced the fallback text of `x-h-translate` and the key `$t` returns. Both are shown again.
- **Fixed: an effect that switched the language ran again on every later language change.** An `x-effect` calling `$i18n.changeLanguage` was run again when the language was switched elsewhere or resources were loaded, and switched the language back.

### Menu

- **Fixed: a checkbox item with `x-text` on its own element lost its check mark, and nothing reported it.** `x-text` sets the text content of its element, which replaces the check mark. `x-h-menu-checkbox-item` now throws an error for `x-text`, `x-html`, `x-h-translate`, `x-h-date-format` or `x-h-include` on its element.
- **Fixed: a submenu item with `x-text` on its own element lost its chevron and its submenu, and nothing reported it.** `x-text` sets the text content of its element, which replaces both. `x-h-menu-sub` now throws an error for `x-text`, `x-html`, `x-h-translate`, `x-h-date-format` or `x-h-include` on its element.

### Navigation Menu

- **Fixed: a trigger with `x-text` on its own element lost its chevron, and nothing reported it.** `x-text` sets the text content of its element, which replaces the chevron. `x-h-nav-trigger` now throws an error for `x-text`, `x-html`, `x-h-translate`, `x-h-date-format` or `x-h-include` on its element.

### Select

- **New: the label can be written inside the option.** A page rendered on the server can then carry it in its markup.
- **Fixed: an option with `x-text` on its own element was never shown as the value of its select, and nothing reported it.** `x-text` sets the text content of its element, which replaces the label the select shows, so the select kept its placeholder after the option was picked. `x-h-select-option` now throws an error for `x-text`, `x-html`, `x-h-translate`, `x-h-date-format` or `x-h-include` on its element.

### Sidebar

- **Fixed: the label of a collapsible group and the button of a collapsible menu item lost their collapse arrow with `x-text` on their own element, and nothing reported it.** The Sidebar page already asked for the text on an element inside. In an `x-h-sidebar-group.collapsed` or an `x-h-sidebar-menu-item.collapsed`, `x-h-sidebar-group-label`, `x-h-sidebar-menu-button` and `x-h-sidebar-menu-nav` now throw an error for `x-text`, `x-html`, `x-h-translate`, `x-h-date-format` or `x-h-include` on their element.

### Slot Picker

- **New: icons above and below the text of a slot.** The `icons` of a slot or tile take `top` and `bottom` next to `left` and `right`, each a centered row.
- **New: a badge on a slot.** The `badge` of a slot or tile puts a count or a dot on one of its corners, shown as a Badge indicator. Its `label`, or its text when it has none, is part of the slot's accessible name.
- **Changed: the icons of one side are stacked in a column.** Two or more icons on the `left` or `right` of a slot or tile sat in a row in the top corner. They are now a column there, and the slot grows to hold it. The markers of a day header stay in a row.
- **New: `data-slot="slot-picker-icons"` on the icons of a slot, a tile and a day header.** `data-position` names their placement.
- **Fixed: the text of a slot ran under the icons in its corners.** A long description on the first line, as in a tile, was drawn under the icon. A slot or tile with `left` or `right` icons now keeps room for them on both sides, so its text is cut short sooner.
- **Fixed: in a picker that scrolls sideways, a slot's time ran under its side icons, and a one-word description ran out of its slot.** A day column is now at least as wide as its slots' times need, with room for their side icons, where it was only as wide as its header. A description or note wider than its slot is cut short with an ellipsis, also a single word.
- **Fixed: the alt text of a slot's icon was not read with the slot.** The `aria-label` of the slot replaced it. The alt texts now follow the time and the description in that label.
- **Fixed: an unavailable slot read "Not available" before the icons in its corners.** A slot that is not clickable is read by its content, and its hidden "Not available" now comes last, as it does in the name of an unavailable slot that stays clickable.
- **Fixed: the "Not available" label of a disabled day was out of view in a picker that scrolls.** It was centered in the full height of its column, which is as tall as the day with the most slots. It now stays centered in the visible part of the day grid.
- **Fixed: the header of a slot with tiles showed its time and its description without a space between them.** The group was named the same way, as in "12:00Group". The two now stand apart, and a description too long for the header is cut short.

### Table

- **Fixed: a tooltip in a pinned cell or a sticky row header was drawn under the sticky header.** In an `x-h-table-container` with the `scroll` modifier, the tooltip of a value in the first row opened over the header, and only the tip of its arrow showed. The cell is now above the header while its tooltip shows, as it is while a menu is open from it.
- **Fixed: a menu opened from a sticky row header was drawn under the row headers below it.** The row header of a container with the `scroll` modifier is now lifted while a popup is open from it, as a `data-sticky` cell is.
- **Fixed: a group button with `x-text` on its own element lost its collapse arrow, and nothing reported it.** The Table page already asked for the title on an element inside. `x-h-table-group-button` now throws an error for `x-text`, `x-html`, `x-h-translate`, `x-h-date-format` or `x-h-include` on its element.
- **Fixed: a collapsed last group drew a double line at the bottom of a table with row borders.** The last row of a table has no line of its own, so it does not sit against the border of its container. While the last group was collapsed, its group row was the last row shown, and it kept its line. It now drops it until the group is expanded again.

### Tooltip

- **Fixed: a tooltip with `x-text` on its own element lost its arrow, and nothing reported it.** `x-text` sets the text content of its element, which replaces the arrow. `x-h-tooltip` now throws an error for `x-text`, `x-html`, `x-h-translate`, `x-h-date-format` or `x-h-include` on its element.
- **Fixed: a tooltip in a pinned table cell that clips its content was cut off by the cell.** With `truncate` on a `data-sticky` cell, only the tip of the tooltip's arrow showed. The tooltip is now placed against the viewport, so it also reaches past a positioned container that clips its content, where it was kept inside or cut off before.
- **Fixed: a tooltip did not follow its trigger when a scrolling table moved it.** With the trigger focused, the tooltip stayed where it had opened. It now moves with its trigger, and is hidden while the trigger is scrolled out of view.
- **Fixed: with the `truncated` modifier, every value was a tab stop, also one that fits.** The Tooltip page asked for `tabindex="0"` on a trigger that is not a control, so each value of a table column was a tab stop. Such a trigger now needs no `tabindex` and is a tab stop only while its text is cut off. A `tabindex` the page set is kept.
- **Fixed: a tooltip whose text changed while it showed stayed where it had opened.** A longer text grew down over the trigger, and under the pointer the tooltip then hid and showed again. A shorter text left the tooltip away from the trigger, with its arrow below its edge. The tooltip is now placed again when its text, the elements in it or their attributes change.

### Tree

- **Fixed: a row with `x-text` on its own element lost its chevron, and nothing reported it.** `x-text` sets the text content of its element, which replaces the chevron, so a row with children no longer showed whether it was expanded. `x-h-tree-row` now throws an error for `x-text`, `x-html`, `x-h-translate`, `x-h-date-format` or `x-h-include` on its element. A row without children, whose chevron is invisible, only stood further left than its siblings written this way and throws now as well.

## v3.8.3

A bugfix release for the Combobox, the Menu, the Select, the Sidebar and the Tile. A `dropdown` combobox no longer raises a ResizeObserver loop error when it opens, a menu now answers a key pressed right after it opens, the Select's search filters text that arrives without a key, such as a paste, and no longer slows down in a long list, a sidebar group label no longer touches the menu below it, and a `line-clamp-` class on a tile description now sets how many lines it shows, and its lines use the full width. There are no breaking changes.

### Combobox

- **Fixed: opening a `dropdown` panel raised a "ResizeObserver loop completed with undelivered notifications." error.** It fired on every open, in every browser, and WebKit reported it as an uncaught error. The panel is now placed in the frame after it shows, and stays invisible until it is placed.

### Menu

- **Fixed: a key pressed right after a menu opened could be lost in Chromium.** The menu now takes focus and listens for keys in the step that opens it, so `Escape`, the arrow keys and `Enter` reach it at once. The same holds for a context menu, for a submenu opened by a key, and when `Left` or `Escape` closes a submenu.

### Select

- **Fixed: text that reached the search without a key did not filter.** A paste, dropped text, dictation, autofill and the text an input method commits now filter the options at once, and a search whose `data-filter` changed from `none` to a filter now filters.
- **Fixed: the search was slow in a long list.** Every option laid the list out again to read its own text, so in Chromium a letter typed in the search of a list with 2,000 options took over three seconds. The options now read their text without a layout.

### Sidebar

- **Fixed: a group label touched the first item of the menu below it.** A group that holds a menu now leaves the same gap below its label as between the menu's items, so a label's hover color and focus ring no longer run into the first item.

### Tile

- **Fixed: a `line-clamp-1` class on a tile description still showed two lines.** A `line-clamp-` class on `x-h-tile-description` now replaces its default limit of two lines.
- **Fixed: a tile description ended its lines short of its right edge.** The description no longer balances the length of its lines, so its text uses the full width.

## v3.8.2

A bugfix release for pages that switch language. A label attribute, such as `data-aria-prev-year` or `data-label-now`, was read once when the component started, so a bound label that changed later kept the old words. Every component now applies such a change at once, and a removed label attribute brings back the default, as does the `aria-label` that names a select's search. A component without a `locale` formats for `<html lang>`, which was also read only once. A later change of `<html lang>` now formats dates, times and file sizes again in the new language, and the chart writes its numbers in that language too. A changed configuration no longer moves an inline calendar back to the selected month, and the date, month and week pickers keep a typed value they refused. There are no breaking changes.

### Audio Player

- **Fixed: a label that changed later was ignored.** A change of `data-play-label`, `data-pause-label`, `data-seek-label` or `data-valuetext-label` now renames the play button and the seek slider at once.

### Bubble

- **Fixed: a label of an audio attachment that changed later was ignored.** A change of `data-play-label`, `data-pause-label` or `data-seek-label` now renames the player's controls at once.

### Calendar

- **Fixed: a label that changed later was ignored.** A change of `data-aria-prev`, `data-aria-next`, `data-aria-views`, `data-today-label`, the view labels or the event labels, such as `data-more-label`, now shows at once.
- **Fixed: a later change of `<html lang>` was ignored.** Without a `locale`, a change of `<html lang>` now names the months, the days and the times again in the new language.

### Carousel

- **Fixed: a label that changed later was ignored.** A change of `data-item-label` on the carousel now renames every slide, and a change of `data-slide-label` renames the indicator buttons.

### Chart

- **Fixed: numbers ignored `<html lang>`.** Data labels, axis ticks, tooltips and pie shares were written in the browser's language. They now follow `<html lang>`, then the browser's language, and a later change of `<html lang>` draws them again.

### Date Format

- **Fixed: a later change of `<html lang>` was ignored.** Without `data-locale` or a `locale`, `x-h-date-format` and every expression that uses `$dateFormat` now formats again in the new language.

### Date Picker

- **Fixed: a label that changed later was ignored.** A change of the calendar's navigation labels, such as `data-aria-prev-month`, now renames its buttons at once, and a change of `data-invalid-label` replaces the message the input shows.
- **Fixed: a later change of `<html lang>` was ignored.** Without a `locale`, a change of `<html lang>` now writes the picked date, the calendar and the `placeholder` hint in the new language.
- **Fixed: a picked date kept its old format without `x-model`.** A changed `locale` now writes the date the input shows in the new format also when the picker has no `x-model`.
- **Fixed: a changed configuration replaced a typed date the picker refused.** With `x-model`, a bound configuration that changed wrote the model's date over the typed text and cleared its message. The text and its message now stay.

### Date Time Picker

- **Fixed: a label that changed later was ignored.** A change of `data-label-time`, `data-label-now`, the time field labels, `data-label-empty` or the calendar's navigation labels now shows at once.
- **Fixed: a later change of `<html lang>` was ignored.** Without a `locale`, a change of `<html lang>` now writes the date, the day period and the calendar's month and day names in the new language.

### File Upload

- **Fixed: a placeholder that changed later was ignored.** A change of `data-placeholder` now shows at once.
- **Fixed: a file size ignored a later change of `<html lang>`.** Without `data-locale`, `x-h-file-size` now writes the size again in the new language.

### Inline Calendar

- **Fixed: a navigation label that changed later was ignored.** A change of `data-aria-prev-year`, `data-aria-choose-month` or the other navigation labels now renames the buttons at once.
- **Fixed: a later change of `<html lang>` was ignored.** Without a `locale`, a change of `<html lang>` now names the months and the days again in the new language.
- **Fixed: a changed configuration moved the calendar back to the selected month.** With a date in `x-model`, a bound configuration that changed, such as a new `max`, showed the month of that date again after the user had moved to another month. The calendar now stays on the month it shows.

### Input Number

- **Fixed: a label that changed later was ignored.** A change of `data-decrease-label` or `data-increase-label` now renames the step buttons at once, and a change of `data-invalid-label` replaces the message the input shows.

### Month Picker

- **Fixed: a label that changed later was ignored.** A change of `data-aria-prev-year` or `data-aria-next-year` now renames the buttons at once, and a change of `data-invalid-label` replaces the message the input shows.
- **Fixed: a later change of `<html lang>` was ignored.** Without a `locale`, a change of `<html lang>` now writes the selected month and the month names in the new language.
- **Fixed: a changed `locale` replaced a typed month the picker refused.** The input showed the selected month again, still marked as not a valid month. The typed text now stays with its message.

### One-Time Password Input

- **Fixed: a cell label that changed later was ignored.** A change of `data-cell-label` now renames every cell at once.

### Range

- **Fixed: a handle label that changed later was ignored.** A change of `data-label`, `data-min-label` or `data-max-label` now renames the handles at once.

### Rating

- **Fixed: a label that changed later was ignored.** A change of `data-value-label` or `data-aria-empty` now changes the announced value at once.

### Select

- **Fixed: a search name that changed later was ignored.** A change of the `aria-label` on `x-h-select-search` now renames the search field at once.

### Slot Picker

- **Fixed: a label that changed later was ignored.** A change of `data-unavailable-label`, `data-time-range-label`, `data-tile-label` or the calendar's navigation labels now shows at once.
- **Fixed: a later change of `<html lang>` was ignored.** Without a `locale`, a change of `<html lang>` now names the days and the calendar's months again in the new language.

### Split

- **Fixed: a gutter label that changed later was ignored.** A change of `data-gutter-label` now renames the gutter at once.

### Step Indicator

- **Fixed: a counter label that changed later was ignored.** A change of `data-step-label` or `data-of-label` now shows in the counter at once.

### Time Picker

- **Fixed: a label that changed later was ignored.** A change of `data-label-hours`, `data-label-minutes`, `data-label-seconds`, `data-label-meridiem`, `data-label-now` or `data-label-ok` now shows at once.
- **Fixed: a later change of `<html lang>` was ignored.** Without a `locale`, a change of `<html lang>` now switches to the clock of the new language, unless `is12Hour` is set, and to its words for the day periods.

### Week Picker

- **Fixed: a label that changed later was ignored.** A change of `data-week-label` now shows in the selected week, in the week rows and in how a typed week is read, and a change of `data-week-column-label`, the navigation labels or `data-invalid-label` shows at once.
- **Fixed: a later change of `<html lang>` was ignored.** Without a `locale`, a change of `<html lang>` now names the month and the days again in the new language.
- **Fixed: a changed `locale` replaced a typed week the picker refused.** The input showed the selected week again, still marked as not a valid week. The typed text now stays with its message.

## v3.8.1

A bugfix release for the Select. A select that holds a value no longer freezes the page when `x-html` inserts it. There are no breaking changes.

### Select

- **Fixed: a select that holds a value froze the page when `x-html` inserted it.** Setting up the select made `x-html` depend on the select's label, so resolving the label inserted the markup again, without end.

## v3.8.0

A feature release that adds two new components - "Activity" and "Code Block". It also adds a fade directive, which fades the edges of a scrolling area without hiding popups.

Existing components gain features. An alert can be shown with a light colored background, as a flat banner or without a frame. A file upload can be a drop zone or a single button, binds its chosen files with `x-model` and can limit their size and number. A combobox panel can be placed against its text field, a select can carry a custom action below its options, a table header cell can hold a button, so a column can be sorted from the keyboard, and a tooltip can show only while its trigger's text is cut off. A calendar's `view` and `date`, a slot picker's `date` and the index of a carousel's shown slide are now two-way, so a page can read and set them. A slot picker takes a number of days per breakpoint and a description for a whole day. Notifications can be added from outside a component, and a native notification can be shown through the site's service worker. A fieldset can show an error about several fields or the whole form, `Esc` closes a popover, and a `max-w-` class widens a dialog or a side sheet. The English words that the calendar, the slot picker, the charts, the number input and the pickers wrote into labels and messages can be replaced. Light tints of the primary and semantic colors, further steps of the standard colors, `border-current`, `line-clamp-none` and `whitespace-normal` are now utility classes.

Most of the release is fixes. A dialog, a sheet and a backdrop now move focus into themselves, keep it there and hand it back when they close, and the page behind them no longer scrolls. A menu and a popover hand focus back to their trigger. Screen readers get names, roles and links that were missing, such as a field's description and error, which are now read with its label. A select, a one-time password input and a range are named by their label, and after a failed submit focus lands on the part of them the user sees. The calendars and the pickers refuse a day that does not exist, such as 31 February, and a typed date that is not in the display format, instead of reading it as another date. A calendar and a slot picker keep keyboard focus, their scroll position and a drag in progress when their events or slots are reloaded. The semantic colors have more contrast, and the text of calendar events and colored slots reaches the contrast minimum in both themes.

Some fixes change what an existing page shows or sends. A time picker now correctly shows a 12-hour or 24-hour clock based on the page locale when `is12Hour` is not set. In a form, the date, date time, month, week and time pickers now send their model value, such as `2026-06-18` or `13:33`, instead of the text their input shows. `x-h-sidebar-menu-action` and the sidebar group actions now throw an error where they cannot be used, in a menu item or a group with the `collapsed` modifier. `x-h-field-title` and the slot picker's `dayIcons` are deprecated. There are no breaking changes.

### Accordion

- **New: the title can be written inside the header.** Text inside `x-h-accordion-trigger` is the title when the trigger has no expression or its expression gives `null` or `undefined`, and an expression that gives a title replaces it.
- **Fixed: an `id` written on the content was replaced.** The content now keeps it, including a bound one that changes later, and the trigger's `aria-controls` points at it.
- **Fixed: content that grew after its item opened was cut off.** An open item kept the height it had when it opened, so content added later, or a nested accordion opened inside it, was hidden below that height. An open item now grows and shrinks with its content.
- **Fixed: an item opened and closed again right away showed its content for a moment.** When the open state changed twice in quick succession, the content faded in while the item was closed and then vanished. It now stays hidden.
- **Fixed: the content was labelled without a role.** The content pointed at its header with `aria-labelledby` but had no role, so assistive technology ignored the label. It is now a `region` named after its header, and a `role` written on it is kept.

### Activity

- **New component.** A vertical list of the steps an AI agent, a pipeline or a job took, one line per step with an icon, a title and an optional description such as a duration or a count. `data-variant` colors a line, `data-status="running"` shimmers the title of a step in progress, and `data-status="pending"` grays out a step that has not started. A line written as a link or a button gets the pointer cursor, a focus ring and an underline on its title while hovered. A step with detail is an `x-h-activity-item`, in which a button line with `x-h-activity-trigger` shows and hides the `x-h-activity-content`, and the content can hold another list.

### Alert

- **New: the `pronounced`, `strip` and `inline` modifiers change the look of an alert.** `x-h-alert.pronounced` keeps the rounded corners and gives an alert with a `data-variant` a light background and a border in the color of that variant. `x-h-alert.strip` shows the alert as a flat banner with square corners, for the top of a page or a section, with the same light background for a `data-variant`. On a strip, `data-border` (`left`, `right`, `top`, `bottom`, `horizontal` for the top and bottom edges or `vertical` for the left and right ones) draws a border on those edges, in the variant color when one is set. `x-h-alert.inline` removes the border, the rounded corners, the padding and the background, so an alert fits inside a card or next to a form.
- **New: alert actions can sit under the text.** With `data-position="bottom"` on `x-h-alert-actions`, the actions get a row of their own instead of sitting beside the title, so buttons with longer text no longer squeeze the title and the description.
- **New: a width class sets the width of an alert.** An alert always filled its column, and a width class set on it, such as `w-auto`, usually lost to that, so a margin such as `mx-4` pushed the alert past the edge of its column and, on a phone, made the page scroll sideways. A width class on the alert, such as `w-auto` or `w-1/2`, now replaces the full width.
- **Fixed: an alert replaced a `role` written on it.** The alert always wrote `role="alert"`, so a `role="note"` on a message that should not interrupt the user was lost. It now sets `role="alert"` only when the element has no `role`.
- **Fixed: the description of a colored alert was gray.** In an alert with a `data-variant`, the description kept the gray color meant for secondary text, which was hard to read on the light colored background of a pronounced or strip alert. The description of every alert with a `data-variant` now uses the regular text color.
- **Fixed: the icon of an alert sat far from its text.** The space between an alert's icon and its text is now 0.5rem instead of 0.75rem.
- **Fixed: bold text or a link in an alert description broke its sentence onto several lines.** The description put each part of its content on a line of its own, so a sentence with a bold value, a link or a value filled in by Alpine broke before and after it. The description now wraps like a normal paragraph.

### Avatar

- **Fixed: changing an avatar image's `src` twice in a row left a timer running.** The image checked every 10 ms whether it had loaded, and a quick second change left one of these checks running until the page was closed. It now waits for the browser to report that it loaded or failed, so no timer runs, not even for a lazy-loaded image that has not scrolled into view.

### Backdrop

- **Fixed: the page behind an open backdrop still scrolled.** Scrolling over the backdrop, or past the end of a scrolling area inside it, moved the page behind. The page now stays in place, with its scrollbar hidden, until the backdrop has closed.
- **Fixed: a backdrop that was open from the start stayed hidden.** A backdrop whose `data-open` was already `true` when it was created, such as one with `data-open="true"` in its markup or one inside a `<template x-if>`, showed only after the value went `false` and back to `true`. It now opens right away.
- **Fixed: opening a backdrop left focus on the control that opened it.** `Enter` and `Space` still pressed that control behind the scrim. Focus now moves into the backdrop, or onto the backdrop itself when nothing inside can take it.
- **Fixed: closing a backdrop could leave focus on the page.** When the value bound to `data-open` changed while the backdrop stayed open, such as `items.length > 0` after another item was added, the backdrop lost track of the control that had opened it. Focus now returns to that control.
- **Fixed: `Tab` could leave a backdrop through a select or an OTP.** The hidden field inside them counted as a tab stop, so `Tab` and `Shift+Tab` could step out of the backdrop or onto that field. They now move only between the controls the user can reach.
- **Fixed: `Tab` could leave a backdrop whose last control was in an inert area.** A control inside an inert element, such as a field in an off-screen carousel slide, counted as a tab stop although it cannot take focus. When such a control came last, `Tab` on the last control that can take focus was not sent back to the first, and focus moved to the page behind. Such controls are no longer counted.
- **Fixed: `Shift+Tab` after a click on the scrim left the backdrop.** Focus moved to the page behind. It now goes to the last control inside the backdrop.
- **Fixed: `Tab` did not move in a dialog opened over a backdrop.** Each of the two pulled focus back to itself, so focus stayed on the dialog's first control. Only the one opened last now handles `Tab`.

### Badge

- **New: a small badge size for counts.** A badge with `data-size="sm"` fits beside a label, such as in a tab, without making the tab taller, and shows a single digit as a circle.

### Breadcrumb

- **Fixed: a menu opened from a breadcrumb was hidden.** The faded edges of a breadcrumb without a variant also hid anything opened from inside it, such as the menu of a collapsed path. A menu or popover now shows in full. Each edge now fades over 2rem, only while items run past it, into the page background or the background of the Harmonia surface around the breadcrumb, and into `--fade-color` when the page sets it.
- **Fixed: a breadcrumb with `nowrap` could make the page scroll sideways.** The items that did not fit still took up room past its edge, and an outline breadcrumb showed them outside its border. They are now cut off at the edge, and a link there scrolls into view when it takes focus.
- **Fixed: a scrolling breadcrumb on a right-to-left page opened at its first item.** The breadcrumb now lays out left to right on such a page, so with `data-overflow="scroll"` it opens at its last item and keeps it in view when the window is resized.
- **Fixed: the focus ring of a link was cut off.** A breadcrumb without a variant was exactly as tall as its links, so the top and bottom of the ring were not drawn. It now has 0.25rem of padding on every side instead of 0.5rem on the left and right, so the ring shows in full.
- **Fixed: an `aria-label` written on the breadcrumb was replaced.** The breadcrumb always named its navigation landmark `breadcrumb`, so a page in another language could not translate the name a screen reader announces. It now sets that name only when the element has no `aria-label` or `aria-labelledby`.

### Calendar

- **New: `view` and `date` are two-way.** Once the user had moved away, assigning a `view` or `date` the configuration held before did nothing. The calendar now writes the view the user picks and the day the user moves to back to its configuration, so a page can read them and send the calendar back to a view or day it set before. A configuration that leaves out `view` or `date` gets the ones the calendar starts with.
- **New: `data-all-day-label`, `data-time-range-label`, `data-unconfirmed-label`, `data-rejected-label`, `data-event-count-label` and `data-has-events-label`.** The label of the all-day row and the words screen readers hear for events and days ("all day", "to", "unconfirmed", "rejected", "3 events", "has events") were fixed English text. Each can now be set on the calendar.
- **Fixed: screen readers heard an English "today" on today's date in the month and year views.** The word could not be translated. It is gone, since screen readers already announce the day as the current date.
- **Fixed: the week heading and the names of the year view's months used the English date order in every language.** A week across New Year also showed only the second year. Both now follow the locale, and the heading shows both years.
- **Fixed: a calendar left open past midnight kept marking the previous day as today.** It now moves the today marks at midnight and keeps the scroll position and focus.
- **Fixed: the current-time line of the week and day views did not move.** It now moves every minute.
- **Fixed: reloading the events dropped keyboard focus.** Focus now stays on the same day, on the time grid, or on the same event when it has an `id`. When that is gone or hidden behind "+N more", focus moves to the day's "+N more" button, to the day, or into the time grid.
- **Fixed: an open "+N more" popover jumped to the corner of the window when the events were reloaded or a month view was resized.** It also kept listing the old events, and `Esc` dropped focus to the page. The popover now stays on its day and lists the new events, or closes when the day no longer overflows and moves focus to the event or the day.
- **Fixed: `Esc` pressed right after a "+N more" popover opened was ignored.** The popover moved focus into its list at once but started listening for `Esc` and for a click outside a moment later, so a key pressed in between, as a test script does, did nothing. It now listens as soon as it opens.
- **Fixed: resizing a month view dropped focus from a "+N more" button or from an event that no longer fit.** Focus now stays on the button, moves to it from an event it hides, and moves to the day when the day fits again.
- **Fixed: after a click on a day of the month view, the arrow keys started from the day focused before.** They now start from the clicked day.
- **Fixed: reloading the events through a new configuration reset the view and period the user chose.** A new configuration that repeats the last `view` and `date` the page set now keeps the view and period the user chose.
- **Fixed: in WebKit-based browsers the week and day time grid could not be scrolled from the keyboard when it held no events.** Accessibility audits reported it in every browser. The grid is now a tab stop while it scrolls, so `Tab` reaches it everywhere and the arrow keys scroll it.
- **Fixed: a background refresh of `events` ended a drag in progress.** The drag now carries on when the new list has a draggable event with the same `id` on the same day, and `event-drop` reports that event. Otherwise the drag ends without a drop.
- **Fixed: reloading the events scrolled the week and day time grid back to its starting position.** It now stays where the user scrolled it, also after a drop the page applies.
- **Fixed: screen readers could not tell which day is today in the week and day views.** Today's column is now announced as the current date, as in the month and year views.
- **Fixed: screen readers could not move through the months of the year view by week, and accessibility audits reported their days.** Each month now groups its days into a row per week, as the month view does.
- **Fixed: the weekday names of the month and year views were not announced as column headers.** In the month view, accessibility audits also reported their row. They are now the column headers of each grid.
- **Fixed: in a card, the calendar's days and events sat on the card color.** They now sit on the page background, and the toolbar keeps the card color.
- **Fixed: the text and outlines of events had too little contrast.** Most colors were affected, including the default blue, and yellow events had white text in the dark theme. Every fill but the yellow one is darker, yellow events have dark text, and outlined events use a shade picked for each theme, so text reaches 4.5:1 and outlines 3:1 in both themes. The start time in the week and day views is no longer faded.
- **Fixed: `PageUp` and `PageDown` on the last days of a month skipped a month or stayed in it, and so did Previous and Next in the month view.** `PageDown` or Next on 31 January went to March. They now go to the same day of the other month, or its last day when that month is shorter. In the year view, `PageUp` and `PageDown` leave focus where it is.
- **Fixed: on a right-to-left page, the calendar was mirrored with its parts on the wrong sides.** It now lays out left to right.
- **Fixed: a locale tag the browser cannot read broke the calendar.** A page language or a `locale` that is not a valid BCP 47 tag, such as `en_US` in place of `en-US`, made the browser throw an error, and the calendar showed its toolbar without any days. Such a tag is now skipped with a console warning. A malformed `locale` falls back to the page's `<html lang>`, and a malformed `<html lang>` to the browser's locale.
- **Fixed: an event whose date-time has a day that does not exist was shown on a later day.** An event starting at `2026-02-31T10:00` appeared on 3 March. It is now left out, as one starting on `2026-02-31` is.

### Card

- **Fixed: a hidden first or last part still changed the card's padding.** With a part hidden by `x-show` or the `hidden` attribute, a header above hidden content lost its bottom padding, and content next to a hidden header or footer kept the smaller padding on that side. Both now get the padding they have when the part is removed.
- **Fixed: a hidden action still took a column in the header.** The description moved beside the title and squeezed it into a narrow column. A hidden action now leaves the title and the description the full width.

### Carousel

- **New: `x-model` binds the index of the shown slide.** A page can open a carousel at any slide, such as the photo the user clicked, and the model follows every move.
- **Fixed: a carousel kept counting slides that were removed.** A carousel whose slides come from a list that changes, such as an `x-for` over a filtered gallery, kept removed slides in its dots and its "N of M" names, numbered new slides past the old end and could show an empty track. It now follows its slides as they are added, removed or reordered, and stays on the slide it shows. When slides before that slide are added, removed or moved, `change` reports its new index.
- **Fixed: a carousel that starts on a later slide slid to it when the page loaded.** It now opens on that slide.
- **Fixed: a `data-start` past the last slide showed an empty track.** It now shows the last slide.
- **Fixed: an `aria-roledescription` written on the carousel or a slide was replaced.** A page in another language could not replace the English words "carousel" and "slide". Each is now kept.
- **Fixed: arrow keys in a field inside a slide moved the carousel.** `Left`, `Right`, `Home` and `End` pressed inside a slide, such as in a text field, now stay with the slide's content.
- **Fixed: `Tab` reached links and fields on slides that are off screen.** Focusing one scrolled the carousel away from the slide it showed. Slides off screen are now skipped, and focus inside a slide that leaves the screen moves to the carousel.
- **Fixed: `change` fired when a move kept the same slide.** Pressing `Home` on the first slide or clicking the active dot no longer fires it.

### Chart

- **New: `emptyLabel`.** A chart with nothing to draw showed `No data`, which a page in another language could not replace. Every chart type now takes that message from `emptyLabel`, `No data` by default.
- **Fixed: a chart named with `aria-labelledby` still announced an English name.** The chart still set its default `aria-label`, such as `Bar chart`, and used it as the caption of its hidden data table, so screen readers read an English title above the chart's values. The chart now sets that name only when the element has no `aria-label` or `aria-labelledby`, and the table has no caption when `aria-labelledby` names the chart.

### Chip

- **Fixed: a popover inside a chip opened under content that follows the chip.** A sticky table header, or anything else after the chip that is layered above the page, covered the open panel. The panel now opens above the page like any other popover.
- **Fixed: the button of a chip with a popover had square corners at the end of the pill.** Its hover color and the ring it shows while the popover is open stuck out past the chip's rounded end. The button now follows the chip's rounded end.
- **Fixed: a colored chip's background was twice as strong as a pronounced alert's.** The `primary`, `positive`, `negative`, `warning` and `information` chips now use the same light tint.

### Code Block

- **New component.** A bordered surface for code, terminal output, logs and diffs. An optional header holds a title and actions such as a copy button, an optional footer holds a control such as a "Show more" button, and actions placed outside a header float over the top right corner of the content, where they show while the block is hovered or focused, and always on a touch screen. The content scrolls or wraps, and is a tab stop while it can scroll. Lines can be numbered from any start line. The numbers stay in view while a long line scrolls, are left out of a selection and are hidden from screen readers. A line can be marked as highlighted, added or removed, and an added or removed line shows a plus or minus marker. `x-h-code-block-copy` on a button copies the text and announces the copy to screen readers. A small size and a negative variant are meant for tool output and errors. Syntax highlighting is left to a highlighter of the page's choice.
- **New: the `--code-block-background`, `--code-block-foreground`, `--code-block-line-number`, `--code-block-highlight`, `--code-block-added` and `--code-block-removed` theme variables.** They color the content's surface, its text, its line numbers, and its highlighted, added and removed lines. They default to the background, the foreground, the muted foreground, the muted color, and tints of the positive and negative colors, and can be edited in the theme generator.

### Combobox

- **New: the `dropdown` variant places the panel against its text field.** The panel has the popover surface, is as wide as the field or its input group, and opens below the field, or above it when it does not fit below and there is more room above. It follows the field as the page or a scrolling area scrolls, and floats over a dialog's footer instead of being cut off by the dialog's content.
- **Fixed: clicking an option took focus from the text field.** When the page hid the panel after the pick, focus was lost and typing no longer reached the field. Focus now stays in the field.

### Date Format

- **New: a value that is not a date is reported in the console.** `x-h-date-format` and `$dateFormat` showed nothing for such a value and logged nothing. They now log a warning with the value, once for each value an element shows, and stay silent for an empty value.
- **Fixed: a day that does not exist in its month rolled over into the next month.** `parse` and `parseRange` read `2/31/2026` as 3 March 2026, and so did `x-h-date-format`, `$dateFormat` and a picker's model for an ISO `2026-02-31` or `2026-02-31T10:00`. `parse` and `parseRange` now return an invalid date for such a day, `x-h-date-format` and `$dateFormat` show nothing, and a picker refuses it.
- **Fixed: a date that is not in the display format was read month first.** With a day-first format that does not use slashes, such as the `de-DE` `06.09.2026`, `parse` and `parseRange` read `06/09/2026` as 9 June. A value that is neither in the display format nor an ISO `YYYY-MM-DD` date is now an invalid date. Text in a format that writes the month as a word or shows a time zone name is still read by the browser.
- **Fixed: a date typed without the text a locale writes around it, or without the spaces in its separators, was misread.** A `bg-BG` date typed without its ` г.` and a `cs-CZ` date typed as `18.6.2027` instead of `18. 6. 2027` were read month first or refused. Both are now read in the display format, also with a custom `order` or `delimiter`.
- **Fixed: a date with a weekday or an era was read month first or not at all.** With a format that shows `Fr., 5.3.2027`, `parse` left the text to the browser, which read it correctly only in a few languages such as English. The date is now read in the display format, with or without the weekday and the era.
- **Fixed: a date with a time was read month first or not at all.** With `options` that add a time, `parse` left text such as the `de-DE` `05.03.27, 14:30` to the browser, which read it as 3 May, and in most languages not at all. `parse` now reads the date and the time in the display format, and the date alone as midnight.
- **Fixed: a date in a calendar other than the Gregorian one was read as a Gregorian date.** In `th-TH`, which counts years in the Buddhist calendar, `parse` read `5/3/2570`, 5 March 2027, as 3 May 2570. With such a calendar, `parse` and `parseRange` now read only an ISO `YYYY-MM-DD` date and return an invalid date for anything else.
- **Fixed: a year-day-month format written with hyphens was read as ISO.** With `order: 'YDM'` and `delimiter: '-'`, or in a locale that writes dates this way, `parse` read `2027-05-03` as 3 May instead of 5 March. The display format is now tried first and ISO after it.
- **Fixed: with `order` set, a date in an Arabic locale could not be parsed back.** The formatted date keeps the locale's invisible direction marks, which `parse` did not expect. It is now read.
- **Fixed: with `order` set, a locale's prefix or the comma after a weekday was used as the separator.** A `de-DE` format with a weekday came out as `18, 6, 2027`. The separator is now the text between the first two fields, so it comes out as `18.6.2027`.
- **Fixed: an ISO year below 100 became a year of the 1900s.** `0026-06-19` was read as 19 June 1926. It is now the year 26.
- **Fixed: a third date in a range was ignored.** `parseRange` read `6/1/2026 - 6/5/2026 - 6/9/2026` as 1 to 5 June. Text with more than two dates now gives an invalid start date.
- **Fixed: a locale tag the browser cannot read broke the formatter.** `$dateFormat` returned nothing, and `x-h-date-format` threw an error that stopped every component after it on the page from starting. Same cause and fix as the calendar.

### Date Picker

- **New: `data-invalid-label` sets the message for a value that is not a date.** The input's message, `Input value is not a valid date.` or `Input value is not a valid date range.`, was always in English. It can now be set on the popup.
- **Fixed: a typed day that does not exist in its month rolled over into the next month.** A typed `31.02.2026` became 3 March 2026. A day outside its month, such as 31 April or 29 February in a non-leap year, is now refused like any other invalid date, and the model keeps its value.
- **Fixed: a typed date in another format was read month first.** On a `de-DE` page, which writes 6 September as `06.09.2026`, a typed `06/09/2026` became 9 June 2026. A date in neither the display format nor ISO `YYYY-MM-DD` is now refused, and the model keeps its value. A date typed without the locale's own text around it, such as the ` г.` of `bg-BG`, or without the spaces in its separators is now read in the display format.
- **Fixed: a typed date with a weekday or an era was read month first or refused.** With `options` that add a weekday, a `de-DE` picker shows `Fr., 18.6.2027`, and editing that text made the input invalid. Same cause and fix as the date formatter.
- **Fixed: a typed date in a calendar other than the Gregorian one was read as a Gregorian date.** In `th-TH`, a typed `5/3/2570` set the model to `2570-05-03`. Such text is now refused, and an ISO `YYYY-MM-DD` date is still read. Same cause and fix as the date formatter.
- **Fixed: a third date typed into a range was ignored.** Same cause and fix as the date formatter.
- **Fixed: the trigger's `aria-controls` named an id that no element carried.** The popup now carries the id the trigger names, or the trigger names the `id` written on the popup, including a bound one that changes later.
- **Fixed: the calendar popup had no accessible name.** Screen readers announced a dialog without saying what it was for. The popup now takes its name from the trigger's label, unless it has an `aria-label` or `aria-labelledby` of its own.
- **Fixed: a range in the model that is not valid reported the message of a single date and kept the previous range selected in the calendar.** It now reports the range message, as a typed range does, and the calendar clears the range.
- **Fixed: after a model value that is not a date, a valid one left the input invalid.** The input showed the new date, but its form could not be submitted. The message now clears once the model holds a valid value.
- **Fixed: `PageUp` and `PageDown` on the last days of a month skipped a month or stayed in it.** `PageDown` on 31 January went to 3 March. They now go to the same day of the other month, or to its last day when that month is shorter.
- **Fixed: picking a month or a year in the calendar could move focus to a day before `min` or after `max`.** Focus now lands on the closest day inside them.
- **Fixed: the calendar opened with focus on the selected day while today held its tab stop.** `Tab` and `Shift+Tab` could land on today, and after a reopen the arrow keys started from the day focused the last time. The day the calendar opens on is now its tab stop, and the arrow keys start from it.
- **Fixed: the calendar reopened on the last month shown.** It now opens on the month of the value or of a range's start, and without a value on the current month, or the nearest month inside `min` and `max`.
- **Fixed: a range of two adjacent days showed a gap between them.** The two days now read as one bar, as in a longer range.
- **Fixed: on a right-to-left page, the picker was mirrored with its parts on the wrong sides.** It now lays out left to right.
- **Fixed: a form received the text the input shows instead of the date.** A date picker in a form sent its date as displayed, such as `6/18/2026`, so the value depended on the locale and the display format. The form now receives the model value, `2026-06-18`, and a range as one ISO 8601 interval, `2026-06-18/2026-06-25`. The input's own value still holds the text shown.
- **Fixed: a form reset emptied the input but kept the date.** The model and the calendar still held the date, and a click on that day in the calendar then cleared it instead of picking it. The picker and its model now take the value the reset gives the input: the date in its `value` attribute, or no date without one.
- **Fixed: without `x-model`, text already in the input was not read.** A date in the input's `value` attribute was shown as written and not selected in the calendar, and so was the text Firefox writes back into the input after a reload. A form then received that text instead of the date. The picker now reads it as its date.
- **Fixed: a locale tag the browser cannot read stopped the page.** The date picker threw an error, and no component after it on the page started. Same cause and fix as the calendar.

### Date Time Picker

- **New: `data-label-empty`.** A time segment without a value was announced as `empty` whatever the language of the page. The word can now be set on the popup.
- **Fixed: the day periods were written `AM` and `PM` in every locale.** With `is12Hour`, the input and the AM/PM segment now use the words of the locale, before the time where the locale puts them, so 14:30 reads `午後 02:30` in `ja-JP`.
- **Fixed: a 12-hour clock counted from 1 to 12 in every locale.** Same cause and fix as the time picker.
- **Fixed: the input did not follow a change of a bound `locale`, `is12Hour`, `seconds` or date format.** It kept its old text until the next pick, while the time editor already showed the new clock and day periods.
- **Fixed: a model with an invalid date kept the previous day.** The input showed that day with the new time. The day is now cleared and the console reports the value, as in the date picker. A day that does not exist, such as 31 February, no longer rolls over into the next month.
- **Fixed: the trigger's `aria-controls` named an id that no element carried.** Same cause and fix as the date picker.
- **Fixed: the popup had no accessible name.** Same cause and fix as the date picker.
- **Fixed: `PageUp` and `PageDown` from the last days of a month skipped a month or stayed in it.** Same cause and fix as the date picker.
- **Fixed: picking a month or a year in the calendar could move focus to a day before `min` or after `max`.** Same cause and fix as the date picker.
- **Fixed: the calendar opened with focus on the selected day while today held its tab stop.** Same cause and fix as the date picker.
- **Fixed: the calendar reopened on the last month shown.** Same cause and fix as the date picker.
- **Fixed: on a right-to-left page, the picker was mirrored with its parts on the wrong sides.** Same cause and fix as the date picker.
- **Fixed: a form received the text the input shows instead of the date and time.** It received `6/18/2026 13:33` and now receives the model value, `2026-06-18T13:33`. Same cause and fix as the date picker.
- **Fixed: a form reset emptied the input but kept the date and time.** Same cause and fix as the date picker. A day or a time picked without the other is cleared too.
- **Fixed: without `x-model`, text already in the input was not read.** Same cause and fix as the date picker. Text the picker cannot read is removed, since its input cannot be typed into.
- **Fixed: a locale tag the browser cannot read stopped the page.** Same cause and fix as the date picker.

### Dialog

- **New: a `max-w-` class sets the width of a dialog.** A `max-w-` class on a dialog lost to its default width of 32rem, so a wider dialog needed an inline style. The class now replaces the default width. On a narrow screen the dialog keeps its margin to the screen edges, and a fullscreen dialog still fills the screen.
- **Fixed: the page behind an open dialog still scrolled.** Scrolling over the overlay, or past the end of the dialog's body, moved the page behind. The page now stays in place, with its scrollbar hidden, until the dialog has closed.
- **Fixed: a dialog taller than the screen grew past it.** Its header and footer ended up off screen and its body did not scroll. The dialog is now never taller than the screen, so a body in `x-h-dialog-content` scrolls between the header and the footer.
- **Fixed: footer actions that did not fit in one row stuck out of the dialog.** From the `sm` breakpoint up, the first action reached past the dialog's left edge, where nothing could scroll to it. The actions now wrap onto further rows, aligned to the end.
- **Fixed: a dialog with nothing focusable inside left focus on the page.** In a dialog that only shows progress, such as a spinner while a payment is processed, `Enter` and `Space` still pressed the control that opened it behind the scrim. The dialog now takes focus itself, so a screen reader announces its title, and hands focus back on close.
- **Fixed: the dialog was not exposed as modal.** It now carries `aria-modal="true"`, so assistive technology treats the page behind it as inert.
- **Fixed: the dialog replaced a `role` set on it.** The dialog always wrote `role="dialog"`, so a confirmation marked `role="alertdialog"` lost that role. It now sets `role="dialog"` only when the element has no `role`.
- **Fixed: opening a dialog focused only an input, a textarea or a button.** A select, a listbox or a link was passed over, and a disabled first button took no focus. Focus now goes to the control marked `autofocus`, otherwise to the first field or widget, or to the first button when there is none, or to the first link when there is neither. Disabled controls are skipped.
- **Fixed: a dialog that was open from the start stayed hidden.** Same cause and fix as the backdrop.
- **Fixed: `Tab` could leave a dialog through a select or an OTP.** Same cause and fix as the backdrop.
- **Fixed: `Tab` could leave a dialog whose last control was in an inert area.** Same cause and fix as the backdrop.
- **Fixed: `Shift+Tab` after a click on the dialog's own surface left the dialog.** Focus moved to the page behind. It now goes to the last control inside the dialog.
- **Fixed: a dialog moved focus back to its first field while it stayed open.** This happened when the value bound to `data-open` was updated without closing the dialog, such as `items.length > 0` after another item was added, and closing the dialog then left focus on the page. Focus now moves only when the dialog opens, and returns to the opener when it closes.
- **Fixed: `Tab` did not move in a dialog opened over another dialog or a backdrop.** Same cause and fix as the backdrop.
- **Fixed: closing a dialog together with the dialog, sheet or backdrop it was opened from left focus on the page.** Focus went back into the surface that was closing with it. It now returns to the control that opened the first of them.
- **Fixed: a header above content hidden with `x-show` or the `hidden` attribute sat against the dialog's bottom edge.** Same cause and fix as the card.

### Expansion Panel

- **Fixed: an `id` written on the content was replaced.** The content now keeps it, including a bound one that changes later, and the trigger's `aria-controls` points at it.
- **Fixed: the content was labelled without a role.** The content pointed at its header with `aria-labelledby` but had no role, so assistive technology ignored the label. It is now a `region` named after its header, and a `role` written on it is kept.

### Fade

- **New: `x-h-fade` fades the edges of a scrolling area.** Each edge fades while there is more content beyond it. A select list, menu, picker or popover opened from inside the area is drawn over the fade and stays visible past the area's edge, where a `fade-*` mask would hide it. The fade takes the page background, or the background of the Harmonia surface it is inside, such as a card, a dialog or a toolbar. `--fade-color` sets its color on any other background, and `--fade-size` its length.

### Fieldset

- **New: `x-h-fieldset-error` shows an error about several fields or the whole form.** A field error shows only next to an invalid control, so such a message, for example an answer from the server, had nowhere to go. A fieldset error is always shown, and screen readers announce it when it appears.
- **Fixed: screen readers did not read a field's description and error.** While they are shown, a field now links them to the control its label names, so they are read with the label. A select, a one-time password input and a range are linked too, and need no `for` on the label. Ids already in the control's `aria-describedby` are kept.
- **Fixed: `data-validate="immediate"` set on a field itself did not color its label.** The error showed, but the label turned red only when an element around the field carried the attribute.
- **Fixed: a vertical field stretched a checkbox, radio or switch to its full width.** The small square became a wide box across the field. These controls now keep their own size in a vertical field, and in a responsive field below its breakpoint.
- **Fixed: a horizontal field did not balance the lines of its description and error.** The balancing was tied to a horizontal range inside the field, whatever the field's own orientation. It now follows the field's `data-orientation`.
- **Deprecated: `x-h-field-title`.** It still works but will be removed in the next major version. A field's `x-h-label` takes its place.

### File Upload

- **New: the `dropzone` modifier shows a file upload as an area that files can be dropped onto.** Dropped files go into the file input like picked ones, so they fire `change` and submit with the form.
- **New: `x-h-file-upload-trigger` lets a button open the file picker in place of the hidden input.** The button takes the input's place in the tab order and in its field, so a file upload can be a single attach button.
- **New: a file upload works without an input group and without a tag group.** Outside an input group, a click on another control inside the file upload, such as a file's remove button, does not open the file picker.
- **New: a file upload takes an `x-model` for its chosen files.** It holds an array of `File` objects, and writing to it sets the input's files, so a page can remove a single file.
- **New: `data-selection="append"` adds new files to the ones already chosen, on an input with `multiple`.**
- **New: `data-max-size` and `data-max-files` limit the size and the number of chosen files.** `data-max-files` applies to an input with `multiple`. A new `file-reject` event reports each file a pick or a drop refuses, and why.
- **New: `x-h-file-preview` shows an image file and `x-h-file-size` writes a file's size in the page's language.**
- **Fixed: a reset button did not clear a file upload's tags.** After a click on a reset button the tags kept naming the files, while a `form.reset()` call from a script already cleared them.
- **Fixed: a locale tag the browser cannot read left a file size empty.** `x-h-file-size` showed nothing. Same cause and fix as the calendar.

### i18next

- **Fixed: the i18next plugin threw an error where the browser refuses local storage.** In a sandboxed iframe without `allow-same-origin`, reading the saved language threw while the plugin started, and `$i18n.changeLanguage` rejected although the language had changed. The plugin now starts with the language i18next was given, and a changed language lasts until the page is reloaded.

### Icon

- **New: the `ellipsis-vertical` icon.** Three dots stacked vertically, the upright form of `ellipsis`.
- **Fixed: an icon load cut short by leaving the page was logged as an error.** A `data-link` load that ends without a response, such as when the page is left, reloaded or stopped or the network fails, is no longer logged. An HTTP error, such as a missing file, is now logged with its URL and status.
- **Fixed: an icon kept its previous drawing when its new `data-link` failed to load or when its `data-link` and `data-icon` were removed.** The icon is now left empty.
- **Fixed: an empty `data-link` loaded the page itself into the icon.** An empty `data-link` now counts as no link, so the icon shows its `data-icon` or nothing.
- **Fixed: the attributes of a linked file replaced the ones written on the icon and stayed after it changed.** An attribute written on the icon, such as its `id` or `width`, is now kept, and the file's attributes are removed when the icon shows another file or a built-in icon.

### Include

- **Fixed: a fragment load cut short by leaving the page was logged as an error.** A fragment load that ends without a response, such as when the page is left, reloaded or stopped or the network fails, is no longer logged, and neither is a script file of a `data-js` fragment that fails to load. An HTTP error is now logged with its URL and status. `fragment:error` is still dispatched in each of these cases.
- **Fixed: a fragment that finished loading after its path had changed was still inserted.** It replaced the new fragment or, with `data-js`, was added after it, and `fragment:loaded` or `fragment:error` fired for the old path. A load is now dropped when the path changes or is emptied, or the element is removed, before it ends. An HTTP error of a dropped load is still logged.
- **Fixed: with a `<base>` on another origin, a relative path was loaded from that origin.** The path is now refused with the same error as any other cross-origin URL.

### Inline Calendar

- **Fixed: `PageUp` and `PageDown` on the last days of a month skipped a month or stayed in it.** Same cause and fix as the date picker.
- **Fixed: `Tab` moved focus to today instead of the selected day.** The selected day, or the start of a range, now takes the tab stop, also when the value is set after the calendar is shown. Today takes it only when no selected day is shown.
- **Fixed: a range of two adjacent days showed a gap between them.** Same cause and fix as the date picker.
- **Fixed: picking a month or a year could move focus to a day before `min` or after `max`.** Same cause and fix as the date picker.
- **Fixed: a model day that does not exist in its month, such as `2026-02-31`, selected a day of the next month.** It is now refused like any other invalid date.
- **Fixed: a model value that is not a date was not marked.** The calendar now shows a red ring inside its edge until the model is valid again.
- **Fixed: a range in the model that is not valid kept the previous range selected.** The range is now cleared, as a single date is.
- **Fixed: on a right-to-left page, the calendar was mirrored with its parts on the wrong sides.** It now lays out left to right.
- **Fixed: a locale tag the browser cannot read stopped the page.** Same cause and fix as the date picker.

### Input Group

- **Fixed: a click on an addon's text could focus a checkbox or switch in the addon instead of the field.** It now focuses the group's own input or textarea.
- **Fixed: a click on a checkbox, a menu or a popover in an addon moved focus to the field.** The click now stays with what was clicked.

### Input Number

- **New: `data-decrease-label` and `data-increase-label`.** The step buttons were named `Decrease` and `Increase`, which a page in another language could not replace. Both names can now be set on `x-h-input-number`.
- **Fixed: screen readers announced the input as "Number field", in English on every page.** The input no longer sets its own role description, so screen readers use their own name for it, in the user's language.
- **Fixed: the step buttons' `aria-controls` named an id that no element carried when the input's `id` was bound.** They now point at the input's id, including a bound one that changes later.

### List

- **Fixed: a divider stayed under the last visible row when the rows after it were hidden.** A list filtered by hiding rows with `x-show` or the `hidden` attribute ended in a line. The last visible row now has no divider, as when the hidden rows are removed.
- **Fixed: a row whose action was behind a false `x-if` or an empty `x-for` ended in a strip that could not be clicked.** A row leaves room at its end for an action beside its control, and the template of the `x-if` or `x-for` counted as one, though it showed nothing. The strip lit up with the row, but a click on it did nothing. The control now fills the row until the action is rendered.

### Menu

- **Fixed: the menu kept an old size limit when almost no room was left.** With less than 4px of room, its maximum width and height became negative values that the browser ignored, so it kept the limit from an earlier position. The limit now stops at zero.
- **Fixed: picking an item left focus on the page.** Focus now goes back to the trigger, also from a submenu and in a menubar. When an item opens a dialog, focus goes back to the trigger once the dialog closes, or, for a menu opened at a point, to the element that had focus before the menu opened.
- **Fixed: a context menu opened from the keyboard dropped focus when it closed.** Picking an item or pressing `Esc` now hands focus back to the element it was opened on.
- **Fixed: a click on a submenu's opener closed the whole menu.** It now opens the submenu, as a tap does.
- **Fixed: `Enter` and `Space` closed a menu with `data-innerclicks`.** Activating an item from the keyboard now leaves the menu open, as a click does, so a checkbox item can be toggled more than once.
- **Fixed: `data-innerclicks` did not work on each menu on its own.** A submenu with it closed when the menu above it had none, and a menu with it closed after a pick in a submenu without it. Each menu and submenu now keeps its own setting, and when a pick closes only a submenu, focus goes to the item that opens it.
- **Fixed: a click on an item of a submenu that stays open marked the submenu as closed.** Its opener lost `aria-expanded="true"` while the submenu was still shown.
- **Fixed: a submenu opened while its menu was still opening could cover part of its item or open off the screen.** It now moves beside its item once the menu has finished opening.

### Month Picker

- **New: `data-invalid-label`.** The message the input reported for a value that is not a month, `Input value is not a valid month.`, was in English whatever the language of the page. It can now be set on the popup.
- **Fixed: the trigger's `aria-controls` named an id that no element carried.** Same cause and fix as the date picker.
- **Fixed: the popup had no accessible name.** Same cause and fix as the date picker.
- **Fixed: on a right-to-left page, the picker was mirrored with its parts on the wrong sides.** Same cause and fix as the date picker.
- **Fixed: a form received the text the input shows instead of the month.** It received `June 2026` and now receives the model value, `2026-06`. Same cause and fix as the date picker.
- **Fixed: a form reset emptied the input but kept the month.** Same cause and fix as the date picker.
- **Fixed: without `x-model`, text already in the input was not read.** A month in the input's `value` attribute was not selected in the popup, and a picker with a configuration emptied the input. Same fix as the date picker.
- **Fixed: a typed month was read only in English.** A month typed the way the picker shows it in another language, such as `юни 2026 г.`, was refused. It is now read in the language of the picker's locale.
- **Fixed: the popup reopened on the last year shown.** After the year buttons or the keyboard moved it to another year and it was closed, it opened on that year again, with no selected month in view and focus on January. It now opens on the year of the selected month, or on the current year without one.
- **Fixed: a model value that is not a month kept the previous month selected.** The popup still marked that month as the selected one. The selection is now cleared, as in the date picker.
- **Fixed: a locale tag the browser cannot read stopped the page.** Same cause and fix as the date picker.

### Notifications

- **New: notifications can be added from outside a component.** `Harmonia.notifications` in the browser build and the `notifications` export of the module build are the object `$notifications` returns, so a store or a script can add, update and remove notifications and listen to them.
- **New: native notifications through the site's service worker.** Chromium-based browsers refuse the Notification constructor on Android for every notification, and on the desktop for options such as `actions`. When the site's own service worker controls the page, `showNativeNotification()` now shows such a notification through the worker and returns a `Promise`. On Android, `isNativeNotificationSupported()` is then true and the permission can be read and requested. The same holds in `$notifications.native`.
- **New: `data-sound-wait` plays a sound the browser blocked once the user interacts with the page.** Browsers allow audio only after the user has interacted with the page, so the sound of a notification added before that, such as one for a message that arrives right after the page loads, was dropped without the page knowing. With `data-sound-wait` on the overlay, such a sound plays when the user first interacts with the page, as long as its notification is still shown, and when several sounds were kept, only the newest one plays. Without the attribute a blocked sound is still dropped.
- **Fixed: removing a notification could remove a template instead, or fail for an id that is not a CSS identifier.** A notification whose id repeated a template's id removed the `<template>` and stayed shown, and an id such as a record's numeric `42` threw from `remove()` and from the timeout, so the notification never left. Any id now works, and a template is never touched. An id is now always a string, so a listener gets `'42'` for a notification added with the number `42`. A notification added under the id of one that is shown now replaces it, and the timeout of the one it replaced no longer removes it.
- **Fixed: resizing the window could hide a notification.** The overlay chose a notification's list once, when the notification was added, from the width at that moment. Below `lg` only the center lists are shown, and between `lg` and `xl` a center notification is shown at the right. So a notification at the left or the right disappeared when the window narrowed below `lg`, and so did a center one added between `lg` and `xl`, which also stayed at the right when the window widened. One with `timeout: 0`, such as a question that waits for an answer, was gone for good. A shown notification now moves to the list the current width calls for, in both directions, and a control focused inside it keeps focus. The notification object also keeps the position it was asked for, so a listener's `added` callback sees that position.
- **Fixed: a divider stayed under the last visible notification of a notification list when the ones after it were hidden.** Same cause and fix as the list.
- **Fixed: under reduced motion, a button that closes a notification could skip its own click handler.** When the user prefers reduced motion, the overlay removed the notification inside the click that closed it, so an action that carries `x-h-notification-close` before its own `@click`, such as an Open or Undo button, closed the notification without running its action. The notification is now removed once the click has reached every handler on the button.
- **Fixed: a notification added before the overlay was on the page was shown without its sound.** A notification added early, such as from a store's `init()`, was treated like one the user had already seen. Its sound now plays when an overlay first shows it.
- **Fixed: native notifications were reported as supported where the page cannot show them.** Chromium-based browsers on Android expose the Notification API but show notifications only through a service worker, so `isNativeNotificationSupported()` was true, the permission could be granted, and `showNativeNotification()` still returned `null` and showed nothing. Unless the site's service worker controls the page, such a browser is now reported as unsupported. `isNativeNotificationSupported()` is false, `getNativeNotificationPermission()` returns `unsupported`, and `requestNativeNotificationPermission()` resolves to `unsupported` without asking the user, in `$notifications.native` too. Support can be tested only while the permission is not granted yet, so a site that already holds the permission when the page loads is still reported as supported.
- **Fixed: `showNativeNotification()` hid the reason a notification was refused.** When the browser refused a notification, such as one with `renotify` and no `tag`, the function returned `null` and logged that native notifications cannot be constructed on this platform, whatever the reason, and only for the first one. It now logs the browser's own error, once per distinct error.
- **Fixed: in Firefox and WebKit-based browsers the built-in chime did not play for the first notification of a page.** These browsers start the audio output a moment after the page asks for it, and the chime was dropped whenever the output was not running yet, so the first notification with `sound: true` stayed silent even when the user had clicked the button that added it. The chime now plays as soon as the output starts.
- **Fixed: after a chime the browser blocked, the chime of the next notification was dropped too.** A chime blocked before the user interacted with the page left the audio output stopped. The chime of the next notification only started the output again and was dropped itself, so the first notification added after the user interacted stayed silent. That chime now plays.
- **Fixed: in WebKit-based browsers, a sound that came more than a few seconds after the user's last interaction was dropped.** These browsers allow audio only during an interaction until the page has started its audio in one. A later click did not change that, so on a page whose notifications arrive from the server, both the chime and audio files could stay silent for good. An overlay with `data-sound` now gets its default sound ready at the user's first interaction, and any other sound is made ready at the first interaction after it was asked for, so the sounds that follow play. Audio files now play one at a time, so a notification's audio file stops one that is still playing.
- **Fixed: a notification added with an empty id never left.** `add()` with `id: ''` showed a notification that its timeout could not remove, and with `id: null` every such notification shared one id. An empty id now counts as not given, and the notification gets a generated one.
- **Fixed: a leaving notification was removed before its fade ended.** The notification was removed 250 ms into its 300 ms fade. It is now removed when the fade ends.
- **Fixed: at a window exactly as wide as the `lg` or `xl` breakpoint, notifications were placed for the narrower layout.** At exactly 1024 px every notification was shown in the middle of the right half, and at exactly 1280 px a center notification was shown at the right. The overlay now changes a notification's place at the same width as its layout changes.

### One-Time Password Input

- **Fixed: a failed submit left focus on the hidden native input.** Focus was invisible, nothing was announced, and a typed key went into the hidden input, so the submitted code changed while the cells stayed as they were. Focus now moves on to the first empty cell, or to the last one when the code is complete, and a click on a `<label for>` that points at the input lands there too.
- **Fixed: the label of a field did not name the control.** The group kept its default name whatever the label said. The field's label now names the control unless the control carries an `aria-label` or `aria-labelledby` of its own.
- **Fixed: a `<label for>` pointing at the inner input did not name the control.** Outside a field the group kept its default name, "One-time password". Such a label now names the control unless it has a name of its own.
- **Fixed: every cell was a tab stop.** `Tab` stopped at each cell, although the control is documented as a single tab stop. `Tab` now enters at the first empty cell, or at the last one when the code is complete, and the next `Tab` leaves.
- **Fixed: focus could pass the first empty cell.** `Right`, `End` and a click or a tap moved focus to any cell, so a code could be typed out of order. Focus now stops at the first empty cell, or at the last one when the code is complete, whatever moves it, and returns there when the code is emptied while focus is on a later cell.
- **Fixed: removing a character in the middle left a gap the value did not have.** `Backspace` and `Delete` emptied the cell and left the later characters where they were, while the inner input already held them joined. The characters after a removed one now move one cell toward the start, so the cells always show the value. A character typed in that cell right after the removal is inserted before them.
- **Fixed: a code pasted or autofilled right after a form reset did not fire `complete`.** After a reset to an empty code the control still treated the code as complete, so a new code that arrived in one piece did not fire the event. A reset now clears that.
- **Fixed: a form reset left the cells marked invalid.** After a failed submit the cells kept `aria-invalid` through a reset, so the code stayed red and the error of its field stayed on screen. A reset now takes the mark back, as it does for a native input.
- **Fixed: in Firefox, a click on a label pointing at the inner input showed the error of the field before any submit.** The click focused the hidden input, and Firefox treats an input whose value was written by a script as edited by the user once it loses focus. The error of the field then showed, although the cells were not marked. A click on such a label now moves focus straight to the code.
- **Fixed: a code typed on a phone's keyboard did not reach the value.** A character a touch keyboard or an input method wrote into a cell, as Chrome on Android does for letters, stayed in the cell only, so the code showed while the value and its model stayed empty, focus did not move on, `complete` did not fire and a `required` code refused the submit. Such a character is now taken like a typed one, and a character removed the same way is removed from the value too.
- **Fixed: a character the code does not accept emptied the cell it was typed over.** A space, or a character such as a period that a phone's keyboard wrote into the cell, removed the character the cell held. The cell now keeps its character, as it does for any other refused key.
- **Fixed: a code a phone's keyboard wrote into one cell kept only its first character.** A cell took a single character, so a whole code from the keyboard's clipboard suggestion was cut to its first one. It now fills the cells from that cell on, as a paste does.
- **Fixed: removing a group left the remaining cells with their old numbering.** After a group was removed, such as by an `x-if`, the first of three remaining cells was still announced as "Digit 4 of 6", and no cell offered the code from a text message when the removed group held the first cell. The remaining cells are now numbered again.

### Pagination

- **Fixed: an `aria-label` written on the pagination was replaced.** The pagination always named its navigation landmark `pagination`, so a page in another language could not translate the name a screen reader announces. It now sets that name only when the element has no `aria-label` or `aria-labelledby`.
- **Fixed: a previous or next link had no name on a small screen.** Below the `sm` breakpoint the label was removed together with its text, so a screen reader announced a link without a name. The label is now only hidden from view there and still names the link.
- **Fixed: the ellipsis was not announced.** To a screen reader it was an empty list item, so nothing said that pages were left out. It is now an image named `More pages`, and an `aria-label` or `aria-labelledby` written on it replaces that name.
- **Fixed: a link with `aria-disabled="true"` looked enabled.** Only a link written as a `<button disabled>` was dimmed. A link with `aria-disabled="true"` is now dimmed too and cannot be clicked.
- **Fixed: a page link written without a value logged an error.** `x-h-pagination-link` with no expression threw an Alpine expression error. It is now a link that is not the current page.
- **Fixed: a link written as a `<button>` showed the default cursor.** It now shows the pointer, as a link written as an `<a>` does.

### Popover

- **New: `Esc` closes a popover.** It does so while focus is inside the popover or on its trigger, and leaves a dialog or sheet around the popover open. A popover that is opened and closed manually is left to the page.
- **Fixed: a popover clipped the popup of a picker or a select inside it.** The popover's own `overflow-auto`, or `overflow-hidden` with the `no-scroll` modifier, cut the calendar of a date picker at the popover's edge and scrolled the popover's own content away when the calendar took focus. An `overflow-` class on the popover now replaces the built-in one, so `overflow-visible` lets such a popup open in full.
- **Fixed: a calendar, a select list or a popover opened inside a popover with `data-innerclicks` stayed open after a click elsewhere in that popover.** The popover stopped every click inside it, so the click never reached the part that closes them. The popover no longer stops a click inside it and only ignores that click itself, so the click now also reaches a click handler on an element around the popover.
- **Fixed: `data-max-w` was ignored with the `no-scroll` modifier.** The modifier dropped the width limit together with the height limit. It now lifts only the height limit.
- **Fixed: the popover kept an old size limit when almost no room was left.** Same cause and fix as the menu.
- **Fixed: an `id` written on the popover was replaced.** The popover now keeps it, including a bound one that changes later, and the trigger's `aria-controls` points at it.
- **Fixed: an `aria-label` or `aria-labelledby` written on the popover was replaced.** The popover always took its name from its trigger. It now does so only when it has neither attribute, and follows a bound `id` on the trigger that changes.
- **Fixed: a popover that closed with focus inside it left focus on the page.** A click inside it or a button that closes it now hands focus back to the trigger, and a dialog opened from inside it hands focus to the trigger when that dialog closes.

### Range

- **Fixed: a failed submit left focus on the hidden native input.** Focus was invisible, nothing was announced, and a typed key went into the hidden input, so the submitted value changed while the slider stayed where it was. Focus now moves on to the first handle, and a click on a `<label for>` that points at the input lands there too.
- **Fixed: the label of a field did not name the slider.** The handle was announced as "Value", and the group of a dual slider as "Range", whatever the label said. The field's label now names the handle unless `data-label` is set, and the group of a dual slider unless it carries an `aria-label` or `aria-labelledby` of its own.
- **Fixed: a `<label for>` pointing at the inner input did not name the slider.** Outside a field the handle was still announced as "Value", and the group of a dual slider as "Range". Such a label now names the slider unless it has a name of its own.
- **Fixed: a form reset left the handles marked invalid.** After a failed submit the handles kept `aria-invalid` through a reset, so screen readers still announced the slider as invalid, and the label of its field stayed red with the error on screen. A reset now takes the mark back, as it does for a native input.
- **Fixed: in Firefox, a click on a label pointing at the inner input showed the error of the field before any submit.** Same cause and fix as the one-time password input.
- **Fixed: a slider inside its `<label>` lost focus to the hidden native input.** Each press on the track or on a handle ended with focus on the hidden input, so the arrow keys did nothing. Focus now stays on the handle that the press moved or landed on.
- **Fixed: a field stretched a vertical slider to its full width.** The thin track became a box as wide as the field. A vertical slider now keeps its own width in a vertical field, and in a responsive field below its breakpoint.

### Select

- **New: `x-h-select-action`, a custom action button below the options.** The action can load the next page of a long list, refresh the options or add a new option.
- **Fixed: a model holding a number never matched its option.** An option's `data-value` is always a string and the select compared it strictly with the bound value, so a model holding a number, such as a record id from a JSON API, showed the placeholder instead of the selected label, and a pick then wrote the string back and changed the model's type. A value is now matched to its option by its string form, in single and multiple mode, and `x-model.number` on the input writes a pick back as a number, like on a native `<select>`.
- **Fixed: a failed submit left focus on the hidden native input.** Focus was invisible, nothing was announced, and a typed key went into the hidden input, so the submitted value changed while the trigger kept showing the placeholder. Focus now moves on to the trigger, and a click on a `<label for>` that points at the input lands there too.
- **Fixed: a select placed before its field's label, or whose label was added later, had no name.** The select looked for the label once, when it initialized. The select now takes its name from the field's label wherever the label is placed and whenever it is added or replaced.
- **Fixed: an `aria-label` on a select in a field was ignored.** The field's label named the select instead. A name of its own now wins, as it does for a one-time password input and a range.
- **Fixed: a `<label for>` pointing at the native input's `id` left the select without a name.** Outside a field the trigger was announced with no name at all. Such a label now names it unless the input carries an `aria-label` or `aria-labelledby`.
- **Fixed: the select's text was smaller than a text field's on small screens.** Below a 48rem viewport a text field and a picker show their text at 16px, and the select kept 14px, so on a phone it read smaller than an input or a time picker beside it. Its search field, a text field itself, stayed at 14px too, so Safari on iPhone zoomed the page when it took focus. The trigger and the search field now take the size of the text fields, 16px below 48rem and 14px from there up.
- **Fixed: the list kept an old size limit when almost no room was left.** Same cause and fix as the menu.
- **Fixed: an `id` written on the list or on a group's label was replaced.** Both now keep it, including a bound one that changes later, and the parts that point at them follow it. A group also keeps an `aria-label` or `aria-labelledby` written on it.
- **Fixed: a key pressed right after the list opened was ignored.** The select started handling keys a moment after its list opened, so an arrow key pressed at once, as a test script does, did nothing, and `Esc` in the search field left the list open and reached the page. Keys now work as soon as the list opens.
- **Fixed: `Tab` in an open list did not move on to the next control.** From an option, `Tab` moved focus to the select's own trigger, in the search field it left the list open, and `Shift+Tab` could leave focus in the closing list, so it dropped to the page, or out of a dialog around the select. `Tab` and `Shift+Tab` now close the list and move focus to the control after or before the select.
- **Fixed: a click on another control while the list was open pulled focus back to the select.** The click closed the list and then focused the trigger, so text typed next did not reach the field that was clicked. Focus now returns to the trigger only after a click inside the select, such as a pick.
- **Fixed: `Space` on the trigger did not close an open list.** The list closed and opened again at once. `Space` now closes it, as `Enter` does.
- **Fixed: the arrow keys stopped working after the list was replaced.** The select kept the first `x-h-select-list` it opened, so a list swapped in by an `x-if` could not be walked with the keyboard. It now follows the list it holds.
- **Fixed: the command key pressed on an option moved focus to the search field.** `Meta` is now ignored like `Ctrl`, `Shift` and `Alt`.

### Sheet

- **New: a `max-w-` class sets how wide a side sheet grows.** From the `sm` breakpoint up a sheet on the left or right grew no wider than 24rem and a `max-w-` class set on it lost to that limit, so a sheet holding a table could only be widened through an inline style. A `max-w-` class on the sheet now replaces the limit.
- **Fixed: the page behind an open sheet still scrolled.** Scrolling over the overlay, or past the end of a scrolling area inside the sheet, moved the page behind. The page now stays in place, with its scrollbar hidden, until the sheet has closed.
- **Fixed: an open sheet did not take, keep or return focus and was not exposed as a dialog.** Opening a sheet left focus on the control that opened it, `Tab` moved into the page behind the overlay, closing left focus on the page, and assistive technology was not told that a modal panel was open. Focus now moves into the sheet: to the control marked `autofocus`, otherwise to the first field or widget, or to the first button when there is none, or to the first link when there is neither, and onto the sheet itself when nothing inside can take it. In a sheet that holds a sidebar and no `autofocus`, focus goes to the sidebar's current item, or to its first control when no item is current. `Tab` and `Shift+Tab` stay inside the sheet, and closing it returns focus to the control that had it before. The sheet is exposed as `role="dialog"` with `aria-modal="true"`, keeps a `role` set on it, and takes its name from an `aria-label` or `aria-labelledby` set on it.
- **Fixed: a sheet whose `data-align` changed while it was closed opened in the wrong place.** A closed sheet is kept off screen past the edge of its side, and after a change of `data-align` it was still shifted toward the old side. The next open showed it a sheet's width away from its new edge, or not at all. A closed sheet now moves to its new side and slides in from it.
- **Fixed: selecting text in a sheet could close it.** In Chromium-based browsers, a press inside the sheet that was released over the overlay, as when a text selection is dragged past the sheet's edge, counted as a click on the overlay. The sheet now closes only when the press started on the overlay.

### Sidebar

- **New: a menu action can be used in a sub menu item.** Beside an `x-h-sidebar-menu-action`, a menu button or nav in an `x-h-sidebar-menu-sub` now leaves room for it, the action takes the hover and active colors of that button, and `autohide` shows it while its own item is hovered or focused.
- **Fixed: a long label ran under a menu action.** A menu button or nav kept its usual end padding beside an `x-h-sidebar-menu-action`, so the label ran under the action and the action's icon was drawn over its last characters. The menu button or nav now leaves room for the action, so the label is cut off before it.
- **Fixed: a menu action sat below its row while a sub menu was shown.** The action was centered on its whole menu item, sub menu included, so it was drawn over the sub menu's items. It now stays on the row of its menu button or nav.
- **Fixed: a menu action in a menu item with the `collapsed` modifier covered the collapse arrow.** Both sit at the end of the menu button, so the two cannot be used together, and `x-h-sidebar-menu-action` now throws an error there.
- **Fixed: group actions in the label of a group with the `collapsed` modifier were buttons inside a button.** That label is the button that collapses the group, so a click on an action also collapsed the group. `x-h-sidebar-group-actions` and `x-h-sidebar-group-action` now throw an error there.
- **Fixed: an `id` written on the content of a collapsible group or on the sub menu of a collapsible menu item was replaced.** Both now keep it, including a bound one that changes later, and the `aria-controls` of the label or button that collapses them points at it.

### Slot Picker

- **New: `days` takes a number of days per breakpoint.** `days` was a single number, so a schedule that shows a week on a desktop and one day on a phone had to change it from a listener of its own. It now also takes an object with a number for `base` and for the `sm`, `md`, `lg` and `xl` breakpoints, each applying from its breakpoint up. The picker follows the viewport and reports the new range through `range-change`.
- **New: `date` is two-way.** `date` moved the range only when its value changed and the picker never wrote it, so once the user had paged away, assigning a day it had held before did nothing. The picker now writes the day it was last moved to, by paging, the `x-h-slot-picker-today` control or the date dialog, back to `date` on the configuration object, as a `Date` when it held one. That day never lies outside `minDate` and `maxDate`. A configuration that leaves out `date` gets the day the picker shows.
- **New: `date-change` event.** Reports the day the picker was moved to whenever it changes, including a day picked inside the range already shown, which dispatches no `range-change`. `range-change` now carries that day as `detail.date`.
- **New: `data-time-range-label` and `data-tile-label`.** The label of a slot joined its start and end time with a fixed `to`, and a tile without a description was named `Option 1`, `Option 2` and so on, so a page in another language had English words in its labels. Both are now templates on the picker, `{start} to {end}` and `Option {index}` by default.
- **New: `dayDetails` describes a whole day.** A day had no counterpart of a slot's description, color, class and data, so a page could mark a leave request that waits for a decision or a public holiday only with an image in the day's header and could not tint the day. `dayDetails` takes an object per day. Its `description` is shown as a pill under the date, in the colors and statuses of a slot, and is read with the day's name. Its `class` and `data` go on the day's column, which now has the `slot-picker-day` slot and carries its `data-date`. The day's slots stay as they are, and a disabled day shows its description too.
- **Deprecated: `dayIcons`.** A day's markers are now the `icons` of `dayDetails`. `dayIcons` still works but will be removed in the next major version.
- **Fixed: a picker that left a week view started on the week's first day instead of the chosen day.** With `firstDay` set, a seven-day picker shows the week holding its `date`, and a `days` lowered from `7` kept the first day of that week, so a week opened on a Wednesday became a view starting on the Monday. When the number of days or the first day changes, the picker now keeps in view the day it was last moved to through `date`, the `x-h-slot-picker-today` control or the date dialog, and paging moves that day along with the range.
- **Fixed: in WebKit-based browsers the day grid could not be scrolled from the keyboard when it held no available slot.** Accessibility audits reported it in every browser. The day grid is now a tab stop while it scrolls, so `Tab` reaches it everywhere and the arrow keys scroll it.
- **Fixed: the day headers of a rounded slot picker poked past its corners.** With nothing above the day grid, the first and last headers kept square corners over the picker's rounded border and focus ring. The day grid now follows the picker's corners.
- **Fixed: the day columns stopped below the last slot in a picker taller than its slots.** The day grid was only as tall as its tallest day, so a picker given a height, such as one filling the rest of the page, showed its columns and the lines between them ending below the last slot and a blank area under them. The columns now reach the bottom of the picker, from the `md` breakpoint up with the `responsive` modifier, and a fully disabled day's label stays centered in its column.
- **Fixed: the date dialog marked the first visible day instead of the day the picker was moved to.** In a week view opened on a Wednesday the dialog marked the Monday, and since the dialog deselects a marked day that is clicked, that Monday could not be picked. The dialog now marks the day the picker was last moved to and opens on its month.
- **Fixed: a selection changed through the model rebuilt the day grid.** A value the page wrote to the bound model, to clear a selection or to select a slot, built every day column again, which dropped keyboard focus from a focused slot, and a picker that started with a selection built its grid twice. The picker now marks the changed slots in place, as a click does.
- **Fixed: today was marked in the day grid by a line only.** The line under today's header had nothing a screen reader could announce. The day's group now carries `aria-current="date"`.
- **Fixed: replacing `slots` during a drag ended the drag.** A background refresh that replaced `slots` while the user dragged a slot rebuilt the day grid, so the drag ended without a drop and a page had to hold its refresh back until the pointer was released. The drag now carries on with the slot on the same day at the same start time in the new list, and `slot-drop` names the objects of the new list. A drag whose slot is gone from the new list, or can no longer be dragged, ends without a drop.
- **Fixed: a slot focused from the keyboard could be hidden under its day header.** The day headers stick to the top of the day grid, and a slot that `Shift+Tab` scrolled into view stopped at the grid's top edge, under its header. The day grid now keeps the height of its headers clear, so a slot that focus scrolls into view stops below them.
- **Fixed: rebuilding the day grid dropped keyboard focus.** When `slots` was replaced, or a `slot-click` or `day-click` handler changed the configuration, the focused slot or day header was replaced and focus fell to the page. Focus now stays on the same slot, tile or day header, and moves to the first button of the same day, or to the day grid, when that one is gone.
- **Fixed: a `date` that is empty or not a real day broke the picker.** A `date` of `null` showed January 1970, an empty string left the picker without days and stopped paging, and a day that does not exist, such as `2026-02-31`, showed 3 March. Such a `date` now counts as not set, so the picker keeps the day it shows, which is today right after loading, and writes that day back to `date`. A value that cannot be read as a date also logs a console warning, and so does such a `minDate` or `maxDate`, which sets no bound.
- **Fixed: a slot's `data` could replace the picker's own attributes.** On a slot without a `color`, a `colored`, `color` or `status` entry in `data` stayed on the slot, and `colored: 'true'` hid its selected fill. Entries named like the picker's own attributes are now skipped.
- **Fixed: the text and the outlines of colored slots and tiles were below the contrast minimum.** Same cause and fix as the calendar's events, which share their colors.
- **Fixed: `PageUp` and `PageDown` in the date dialog skipped a month or stayed in it from the last days of a month.** Same cause and fix as the date picker.
- **Fixed: the date dialog opened with focus on its marked day while today held its tab stop.** Same cause and fix as the date picker.
- **Fixed: picking a month or a year in the date dialog could move focus to a day before `minDate` or after `maxDate`.** Same cause and fix as the date picker.
- **Fixed: on a right-to-left page, the date dialog was mirrored with its parts on the wrong sides.** Same cause and fix as the inline calendar.
- **Fixed: a locale tag the browser cannot read left the slot picker empty.** Same cause and fix as the calendar.

### Spinner

- **New: `data-variant="foreground"` draws a spinner in the color of the text around it.** Outside a button a spinner was always drawn in the primary color, so it could not be seen on a primary background. With `data-variant="foreground"` it takes the text color instead. Inside a button it keeps the color of the button's variant.

### Split

- **Fixed: a split inside a hidden element ignored `data-size` and its stored sizes.** A split that initialized behind `x-show="false"`, in an inactive tab or in a closed dialog measured a container without a size on its first layout, so its `data-size` values had no effect and the panels divided the space evenly once the split was shown. With `data-key`, that even split then overwrote the stored sizes. The split now waits for its first real size and applies `data-size`, in pixels or percent, and the stored sizes to it.
- **Fixed: a split with `data-key` logged an error after every resize where the browser refuses local storage.** In a sandboxed iframe without `allow-same-origin` the sizes could not be saved. They are now left unsaved without an error.

### Table

- **New: `data-border` on the table container is reactive.** The attribute was read once when the container initialized, so a bound `:data-border` that turned true later updated the attribute but drew no border. The border now follows the attribute whenever it changes.
- **New: `data-borders` and `data-fixed` on the table are reactive.** Both were read once when the table initialized, so a bound value that changed later updated the attribute but not the borders or the layout. Both now follow the attribute whenever it changes.
- **New: a table cell can wrap its text.** A cell and a header cell keep their text on one line, and a `whitespace-normal` set on the cell lost to that default, so a column of sentence-long values could only wrap through an inline style. A `whitespace-` class on the cell now replaces the default whenever it is present, and `whitespace-normal` ships with the library.
- **New: a header cell can hold a button that fills it.** A sortable column was a header cell with a click handler, which the keyboard could not reach. `x-h-table-head-button` is a button that goes directly inside a header cell, fills it and takes the table's hover, active and focus styles, so a column can be sorted from the keyboard as well as with the pointer.

### Tabs

- **New: `data-variant` on the tab bar.** The bar always drew the header background, and a `bg-transparent` class set on it won or lost depending on the order of the stylesheet. `transparent` removes the background, so the bar takes the color of the surface it sits on, and `clear` paints it with the page background, for a sticky bar that content scrolls behind. Both keep the bar's line or border, the underline of the selected tab and the sizes.
- **Fixed: a popover or menu in a tab was hidden while the tab list overflowed.** The fade at the edge of an overflowing tab list also hid everything opened from inside the list, so a tab's popover or menu could not be seen. It is now shown in full. The fade is now painted in the color of the tab bar, and in `--fade-color` when the page sets it.
- **Fixed: on a right-to-left page, the tab list faded the wrong edge.** An overflowing list always faded the edge its tabs start at and never the opposite one, wherever the hidden tabs were. The tab list now lays out left to right on such a page, so each edge fades while tabs are hidden beyond it.
- **Fixed: the tabs of an overflowing vertical tab list were too short.** In a vertical list too tall for its container, each tab was 1.75rem tall instead of 2rem. The tabs now keep their height.

### Theme

- **Fixed: the semantic colors had low contrast.** In the light theme, `--negative`, `--positive`, `--warning` and `--information` are darker. Text and icons in them stand out more against the page, and so does white text on a button or badge filled with them. In the dark theme, white text on each of the four colors reaches 4.5:1. `--negative` is lighter there and stands out more against the page, `--positive` and `--information` are darker, so as text they stand out less against it, and `--warning` is amber instead of orange-red. Hover and active shades changed to match where needed. A theme that sets these variables itself is not affected.
- **Fixed: a color scheme listener was called when nothing changed.** Every `setColorScheme()` call notified the listeners, even a call that selected the mode already active, so a listener ran again with the same scheme and mode. A listener now runs only when the shown scheme or the selected mode changes.
- **Fixed: a color scheme listener that removed itself made the next listener miss that change.** Every registered listener is now called, and one that an earlier listener removed is not.
- **Fixed: a color scheme listener that changed the color scheme left the listeners after it with the old one.** They were told about the new scheme first and the old one last. They are now told about the new one only.
- **Fixed: Harmonia did not start where the browser refuses local storage.** In a sandboxed iframe without `allow-same-origin`, reading the saved color scheme threw an error while the library loaded, so no component worked. The page now starts in `auto`, and a selected mode lasts until the page is reloaded.

### Tile

- **Fixed: the tiles of a tile group were not list items.** The group is a list, but its tiles had no role, so the list had no items and accessibility audits reported it. A tile in a group that is a list is now a list item, unless it is a link, a button or a selectable tile, or has a `role` of its own.
- **Fixed: the tile media was exposed as a list.** `x-h-tile-media` set `role="list"` on what only holds an icon, an avatar or an image. It no longer sets a role.

### Time Picker

- **Fixed: the popup was named after the chosen time.** The popup is a modal dialog that took its name from its input through `aria-labelledby`, and a text field referenced this way gives its value as the name, so a screen reader announced the time, such as `10:30`, as the name of the dialog. A name set on the popup itself was ignored, and a popup written before its input, or one whose input has a bound `id`, had no name at all. While it is open the popup now takes the name the input has, from its `aria-labelledby`, its `aria-label` or its `<label>`, and `Select time` when the input has none. A popup that carries its own `aria-label` or `aria-labelledby` keeps it.
- **Fixed: the `locale` did not change the clock.** The picker resolved a locale from its configuration, the page's `<html lang>` or the browser and then ignored it, so it showed a 24-hour clock in every language and `en-US` needed `is12Hour: true` beside it. The locale's own clock now sets whether the input and the popup show 12 or 24 hours, so at 13:33 an `en-US` picker shows `01:33 PM` and a `bg-BG` one `13:33`. A picker on a page whose language uses a 12-hour clock, such as `<html lang="en">`, now shows 12 hours unless it sets `is12Hour: false`. An `is12Hour` of `true` or `false` still decides over the locale. `is12Hour` was documented as defaulting to `false` and now defaults to the clock of the locale. The model and a form's value stay in 24-hour format, while the input's own value is the text shown, so a script that reads it gets `01:33 PM` on such a page.
- **Fixed: the day periods were written `AM` and `PM` in every locale.** A picker on a 12-hour clock showed the English words in its input and its popup whatever its locale, so a `ja-JP` picker with `is12Hour` showed `01:33 PM`. The day periods now take the words of the locale, and the input writes them before the time where the locale does, so the same picker shows `午後 01:33`, lists its day periods before the hours and opens with focus on them.
- **Fixed: a configuration read again while the popup was open scrolled its lists back and broke its next opening.** A configuration that reads data of the page is read again whenever that data changes. With `seconds` left out, such a read while the popup was open scrolled its lists back to the chosen time, and on the next opening focus could stay in the input. The popup now only redraws its lists.
- **Fixed: a clock or `seconds` change while the popup was open could drop keyboard focus.** When the redraw hid the focused option or its column, such as hour `13` on a change to a 12-hour clock, focus fell to the page and `Esc` no longer closed the popup. Focus now moves to the popup's first column.
- **Fixed: a value with seconds could lose them.** A picker that does not set `seconds` shows them when its value has them. A configuration read again undid that, so the seconds column disappeared and the next pick wrote the time without seconds. On a 12-hour clock, a value that arrived after the page loaded was shown without its seconds. Both now keep them.
- **Fixed: the input ignored `seconds` on a 24-hour clock.** With `seconds` on, a value of `13:33` was shown as `13:33` while the popup selected `00` seconds, and with `seconds` off, `13:33:45` kept its seconds in the input. The input now shows `13:33:00` and `13:33`, as it does on a 12-hour clock. An hour written with one digit, such as `9:30`, is shown as `09:30`.
- **Fixed: the placeholder did not follow a change of a bound `locale`, `is12Hour` or `seconds`.** It kept the clock, the day period side and the seconds it started with.
- **Fixed: a picker without `x-model` did not follow a change of a bound `locale`, `is12Hour` or `seconds`.** Its input kept the text it started with and its popup the hours of the old clock. After a change from a 12-hour to a 24-hour clock, the popup selected `01` for `01:33 PM` and the next pick wrote a time 12 hours early, such as `01:40` for 13:40. The input and the popup now show the same time on the new clock.
- **Fixed: `seconds` switched on later left the popup without a selected second.** The input showed `01:33:00 PM`, but the popup selected no second, kept OK disabled and did not write a picked hour or minute. The popup now selects `00`.
- **Fixed: a form reset left a picker without `x-model` on the wrong time.** The input showed its `value` attribute as written, such as `13:33` on a 12-hour clock, and the popup kept the time picked before the reset. Both now show the reset value.
- **Fixed: `Right` did not reach the day period column.** In a 12-hour picker without seconds, `Right` from the minutes and `Left` from the day periods threw an error and left focus where it was. The arrow keys now pass over a column that is not shown.
- **Fixed: the popup's right edge was drawn twice.** In a 24-hour picker, the last column kept its border beside the popup's own. The last column shown now has none.
- **Fixed: a 12-hour clock counted from 1 to 12 in every locale.** With `is12Hour`, a `ja-JP` picker showed 0:05 as `12:05`, where Japanese writes `00:05`. Where the locale counts its 12-hour clock from 0, the hours now run from 0 to 11, so it shows `午前 00:05`.
- **Fixed: an `id` written on the popup was replaced.** The popup now keeps it, including a bound one that changes later, and the input's `aria-controls` points at it.
- **Fixed: the picker kept `aria-expanded="true"` after its popup closed.** The attribute was also written on the picker's wrapper, where it stayed `true` after the popup was closed with `Esc`, OK or a click outside. It is now on the input alone.
- **Fixed: on a right-to-left page, the picker was mirrored with its parts on the wrong sides.** Same cause and fix as the date picker.
- **Fixed: a form received the text the input shows instead of the time.** It received the text shown, such as `01:33 PM`, and now receives the 24-hour value of the model, `13:33`. Same cause and fix as the date picker.
- **Fixed: a picker without `x-model` did not follow a value written to its input.** A bound `:value` that changed, or a script that set the input's value, left the value as written, such as `15:00` on a 12-hour clock, and the popup on the old time. The input now shows the written time on its clock and the popup selects it.
- **Fixed: in Firefox, a reload broke the time of a 12-hour picker without `x-model`.** Firefox writes the text an input showed back into it when the page is reloaded, and the picker read that text as a 24-hour value. `09:33 PM` became `09:33 PM AM`, a picker that writes the day period first, as `ko-KR` does, showed another time, and a form received the text. The picker now reads the text it wrote back into its time, so the input, the popup and the form keep the time picked before the reload.
- **Fixed: a value that is not a time was shown as broken text.** A model of `abc` showed `12:undefined AM` on a 12-hour clock, and `25:99` showed `01:99 PM`. A value that is not a 24-hour `HH:MM` or `HH:MM:SS` time now leaves the picker empty and is reported in the console.
- **Fixed: `x-h-time-picker-popup` outside a time picker failed with an unrelated error.** It threw a `TypeError` about an undefined value. The error now says that the popup must be inside a time picker.
- **Fixed: the error for `x-h-time-picker-input` on an element that is not an input asked for a readonly input.** A readonly input cannot open the popup. The error now asks for an input of type `text`.

### Tooltip

- **New: `x-h-tooltip-trigger.truncated` shows the tooltip only for text that is cut off.** A table of shortened values had to use the `title` attribute to show the full value on hover, because a tooltip showed on every cell, also where the value fits. With the modifier, the tooltip shows only while the trigger, or an element inside it, cuts off its text, as the `truncate` and `line-clamp-` classes do. Such a trigger is not linked to its tooltip with `aria-describedby`, since screen readers already read its full text. The modifier throws an error on an `<input>`, `<textarea>` or `<select>`.
- **Fixed: a long tooltip could run past the edge of the screen.** A tooltip took its width from the element it was positioned in, so inside a positioned element wider than the screen, such as wide scrolling content, it ran past the edge, and on a narrow screen it reached the edges. It now stays inside the visible width of the page, 4px from its edges, and wraps its text at 20rem, or at the `max-w-` class set on it. It fills each line before starting the next instead of evening the lines out, which left part of the tooltip empty, and breaks a word that is longer than a line.
- **Fixed: the arrow of a tooltip at the edge of the screen ran over its rounded corner.** When the tooltip moved sideways to stay on screen, its arrow followed the trigger up to the tooltip's very edge, over the rounded corner and past it. The arrow now stays clear of the corners, and is left out when the tooltip cannot be placed where the arrow reaches its trigger.
- **Fixed: an `id` written on the tooltip was replaced.** The tooltip now keeps it, including a bound one that changes later, and the trigger's `aria-describedby` points at it.

### Week Picker

- **New: `data-invalid-label`.** The message the input reported for a value that is not a week, `Input value is not a valid week.`, was in English whatever the language of the page. It can now be set on the popup.
- **Fixed: the trigger's `aria-controls` named an id that no element carried.** Same cause and fix as the date picker.
- **Fixed: the popup had no accessible name.** Same cause and fix as the date picker.
- **Fixed: on a right-to-left page, the picker was mirrored with its parts on the wrong sides.** Same cause and fix as the date picker.
- **Fixed: a form received the text the input shows instead of the week.** It received `Week 25, 2026` and now receives the model value, `2026-W25`. Same cause and fix as the date picker.
- **Fixed: a form reset emptied the input but kept the week.** Same cause and fix as the date picker.
- **Fixed: without `x-model`, text already in the input was not read.** A week in the input's `value` attribute was not selected in the popup, and a picker with a configuration emptied the input. Same fix as the date picker.
- **Fixed: the popup reopened on the last month shown.** After the month buttons or the keyboard moved it to another month and it was closed, it opened on that month again, with no selected week in view and focus on its first week. It now opens on the month of the selected week, or on the current month without one.
- **Fixed: a model value that is not a week kept the previous week selected.** The popup still marked that week as the selected one. The selection is now cleared, as in the date picker.
- **Fixed: a locale tag the browser cannot read stopped the page.** Same cause and fix as the date picker.

### New utility classes

- **`bg-primary/5`, `bg-positive/5`, `bg-negative/5`, `bg-warning/5` and `bg-information/5`**, light tints of the primary and semantic colors for a surface, are now shipped and documented.
- **`bg-red-600`, `bg-orange-700`, `bg-yellow-300`, `bg-green-700`, `bg-teal-700`, `bg-blue-600`, `bg-indigo-600`, `bg-purple-600`, `bg-pink-600` and `bg-gray-600`, the `-700` text colors with their `dark:` `-400` forms, and `text-yellow-950`**, further steps of the standard colors, are now shipped and documented.
- **`border-current`**, a border in the current text color, is now shipped and documented.
- **`line-clamp-none` and `line-clamp-none!`**, which show clamped text in full, are now shipped and documented.
- **`whitespace-normal`**, which lets text wrap, is now shipped and documented.

### Documentation

- **Field content is documented.** The Fieldset page explains `x-h-field-content`, which groups a label and a description beside a checkbox, radio or switch in a horizontal field, and shows a checkbox and a switch with a description.
- **The Fieldset page says when a field error is shown.** The page listed the field error without stating that it shows only inside a field, while a control in that field is invalid. It now says so, and names the fieldset error as the place for an error that belongs to no single control.
- **The Fieldset page says how to link a description under a legend.** A field links its own description to its control, a fieldset does not, and the page did not say so. It now does, and shows a fieldset that names its description in `aria-describedby`.
- **The Label page has an Accessibility section.** It states that screen readers do not read the required asterisk, and that a field's label names a select, a one-time password input or a range without a `for`.
- **Selectable tiles are shown where their controls are documented.** The Fieldset, Checkbox and Radio pages each show a selectable tile and point to the Tile page for groups of them.
- **The Badge page lists the default badge.** The `data-variant` row left out `default`, the neutral badge shown when no variant is set.
- **The chart pages list the default table headers.** The `tableLabels` row said `English defaults` instead of naming `Category`, `Segment` and `Value`.
- **The Sheet page states the right default alignment.** `data-align` defaults to `bottom`, and the page said `left`.
- **The Theme page tells the mode and the scheme apart.** It said `getColorScheme` returns the active color scheme, while it returns the selected mode, which is `auto` when the scheme follows the system. The page now defines both, says when a listener runs, and its examples no longer read `auto` as light or call the `Harmonia` global from a module.
- **The frame sync example on the Dark Mode page follows the frames.** Its select kept its old value when a mode was picked inside an embedded frame. It now shows that mode.
- **The Combobox page shows results loaded from a server.** A new example waits for the user to pause typing, keeps only the answer to the latest query and shows a spinner while a search runs.
- **The Notifications page states the defaults of a notification.** The `id`, `position` and `timeout` rows now say what applies when the argument is omitted. The page also says that an id becomes the `id` of the rendered notification, so it must be unique in the whole document, template ids included.
- **The Card, Dialog, Input Group and List pages say how to make a part optional.** An optional part is added and removed with `x-if`, because a part hidden with `x-show` or the `hidden` attribute can still change the layout around it.

## v3.7.2

A bugfix release for the Select and the Table. The select trigger no longer keeps showing an option that was removed from the list or that the bound value no longer points at. A menu opened from a pinned table cell is no longer covered by the pinned cells of the rows below, the sticky header or the page's own bars, a right-to-left table pins its row headers to the start edge, and a select list or picker popup inside a table container opens in full. The documentation now states the browser support policy. There are no breaking changes.

### Select

- **Fixed: the trigger kept the label of an option that no longer matched the value.** Removing the selected option from the list, or binding a value that no option carries, left the previous label on the trigger. The trigger now shows the placeholder until an option matches again, and a select without `x-model` also refreshes its label when an option is removed.

### Table

- **Fixed: a pinned cell holding an expanded control that is not a popup stayed above the sticky header of a scrolling table.** A row expander, a tree item or an accordion trigger with `aria-expanded="true"` in a `data-sticky` cell lifted the cell for as long as it stayed expanded, so the cell was painted over the header and footer when the table scrolled. The cell is now lifted only while it holds an open menu, popover, select or combobox (`aria-haspopup` or `role="combobox"` with `aria-expanded="true"`).
- **Fixed: a `data-sticky="end"` cell in a table with column borders drew a 2px line on its inner edge.** The divider of the cell before it met the pinned cell's own border. The cell before a pinned end cell no longer draws its divider, so the line is 1px like the others.
- **Fixed: a menu opened from a pinned cell was covered by a sticky app bar or toolbar.** The cell was lifted only just above its neighbours, so page elements with a higher z-index were painted over the menu. A pinned cell with an open menu, popover, select or combobox is now lifted to the level of the popup itself, so the menu layers like one opened from a plain cell.
- **Fixed: a right-to-left scrolling table pinned its row header column to the end edge.** The `scroll` container now pins body row headers to the start edge, like `data-sticky="start"`.
- **Fixed: a select list or picker popup inside a table container was cut at the container's edge.** The container without the `scroll` modifier was positioned, which anchored the popups into its overflow. It no longer is, so they open in full, as they do in a scrolling container. Content a page positioned absolutely against the container itself now anchors to the next positioned ancestor.

### Documentation

- **Browser support is now stated.** Harmonia's baseline is MDN's Baseline Widely available: web platform features supported in each of the Baseline browsers for at least two and a half years. See Versioning and Support.
- **Inputs inside a table require their `table` modifier.** The table page and every input page say so, where the wording used to read as optional.

## v3.7.1

A bugfix release for the Table. A menu opened from a pinned (`data-sticky`) cell is no longer covered by the pinned cells of the rows below it. There are no breaking changes.

### Table

- **Fixed: a menu opened from a pinned cell was painted under the pinned cells of the following rows.** Their buttons showed through the part of the menu over the pinned column, and a click there reached the other row's button instead of the menu item. A pinned cell holding an open menu, popover or select now sits above the other pinned cells and the sticky header and footer.

## v3.7.0

A release that pins a table column. A table header cell or cell with `data-sticky="start"` or `data-sticky="end"` stays at that edge while the other columns scroll, so a column of row actions no longer scrolls out of view. There are no breaking changes.

### Table

- **New: `data-sticky="start" | "end"` on `x-h-table-head` and `x-h-table-cell`.** The cell is pinned to that inline edge of the scrolling container (right to left aware), sits above the cells that scroll under it, draws a border on its inner edge, and takes its row's hover, active and selected colors. It works with and without the `scroll` modifier and in a fixed-layout table.
- **New: the `--table-surface` CSS variable,** the background of a pinned cell. It defaults to `--background`, a card and a popover set it to their own surface, and it can be set on the container for any other surface.

## v3.6.3

A bugfix release for the Select. A select with many options no longer freezes the page: mounting 1,400 options took 13 seconds and every change of the bound value 9 seconds, and both now complete well under a second. There are no breaking changes.

### Select

- **Fixed: a select with many options froze the page on mount and on every value change.** Each option refreshed the trigger label by walking every other option, so the cost grew with the square of the option count: 1,400 options took 13 s to mount and 9 s per change of the bound value. The label is now refreshed once per select per change, and both costs are linear, 133 ms and 8 ms for the same 1,400 options.

## v3.6.2

A bugfix release for the Input Number. A number input bound with `x-model.number` no longer loses a zero typed after the decimal point, so `1.05` stays `1.05`. The Separator page now marks `data-orientation` as required, which the component has always needed. There are no breaking changes.

### Input Number

- **Fixed: a bound number input dropped a zero typed after the decimal point.** Typing `1.05` could end as `15` and `0.05` as `5`, and deleting a digit after the point could remove the point itself. The field now keeps exactly what is typed and the bound value follows it.

### Documentation

- The Separator page now marks `data-orientation` as required. The attribute was listed as optional, but a separator without it has no height or width and never showed. The component itself is unchanged.

## v3.6.1

A bugfix release for the Select. A select low in a scrolling form no longer makes the whole page scroll, and a failed submit now scrolls the form's own scroller to the select. There are no breaking changes.

### Select

- **Fixed: a select low in a scrolling form made the whole page scroll.** Its hidden native input was placed against the page, so it stretched the document below the window, and a failed submit scrolled the window instead of the form's own scroller. The input now stays inside the select.

## v3.6.0

A release that lets the slot picker manage a schedule, not only pick from one. Added a context menu event on slots, dropping a slot onto another, clickable day headers with markers, the original slot objects in every event, clickable unavailable slots, a `firstDay` option, per-slot hover text and a `range-change` event. The menu can now open at any point on the page. Charts take their colors from the new `--chart-color-1` to `--chart-color-12` theme variables, and the standard color names are deprecated as chart colors. The `min-w` and `max-w` utility classes gain the `fit`, `min` and `max` sizes. It also fixes an input group that showed no error for a natively invalid control, a number input whose value changed when scrolling over it, four slot picker bugs, the shared calendar ignoring a `firstDay` of `0` and a list or notification list whose last item kept a bottom border when an Alpine template followed it. There are no breaking changes.

### Chart

- **New: `--chart-color-1` to `--chart-color-12` theme variables.** They default to the standard blue, red, green, orange, purple, teal, pink, indigo, yellow, gray, white and black, and the theme generator edits them. Series and slices without a `color` cycle through the first nine.
- **New: `color-1` to `color-12` as `color` and `palette` values.** Each paints with the matching theme variable.
- **Deprecated: the standard color names (`red`, `blue`, ...) as `color` and `palette` values.** They still work but they will be removed in the next major version.
- **The `color` in `chart-hover`, `chart-leave` and `chart-click` events reports `color-1` to `color-9` for series without an explicit color** instead of a standard name.

### Date Picker

- **Fixed: `firstDay: 0` was ignored once another first day had been set, and a string value scrambled the weekday header.** The calendar is shared, so this applies to every component that shows one.

### Input Group

- **Fixed: an input group showed no error for a natively invalid control.** It now follows the same validation timing as the other controls.

### Input Number

- **Fixed: scrolling over a focused number input changed its value instead of scrolling the page.** The value now changes only by typing, with the arrow keys or with the step controls, on every browser.

### List

- **Fixed: the last item kept a bottom border when an Alpine template followed it.** An `x-for` or an empty-state `x-if` template at the end of the list no longer counts as a row, so the dividers stop at the last item.

### Slot Picker

- **Fixed: an empty `slots` array showed the generated schedule.** It now shows every day empty, unless `fillEmptyDays` is set.
- **Fixed: the visible range jumped back to `date` whenever the configuration changed.** Now, only a new `date` moves it.
- **Fixed: a click after a drag could be swallowed.** The next click on a slot was ignored after a drop outside the dragged slot.
- **Fixed: day columns ran into each other in a narrow picker.** They now keep the width of their header, and the picker scrolls sideways.
- **New: `range-change` event.** Reports the first and last visible dates whenever the range changes.
- **New: `slot-contextmenu` event.** Dispatched by a right-click, a long press or the keyboard on a slot, tile or tile group, with the point to open a menu at. Cancel it to suppress the browser's own menu.
- **New: `dropMode: 'slot'`.** Drops a slot or tile onto a `droppable` slot instead of reordering a list. `slot-drop` names the dragged item and the target.
- **New: clickable day headers and markers.** `clickableHeaders` turns each header into a button dispatching `day-click`, and `dayIcons` adds markers to a header's corners.
- **New: events carry your original objects.** `slot-click`, `slot-drop` and `slot-contextmenu` include `item` and `parent`. Cells, tiles and tile groups carry `data-date`, `data-start` and `data-key`, and a slot or tile can set its own `class` and `data` attributes.
- **New: `clickable` on an unavailable slot or tile.** It stays a button that dispatches `slot-click` but can never be selected.
- **New: `firstDay` option.** Sets the first weekday of the date dialog and, with seven visible days, aligns the window to calendar weeks.
- **New: `tooltip` on a slot or tile.** Replaces the default hover text. An empty string removes it.
- **Today's day header is underlined in the primary color instead of coloring the day name,** which could be hard to read on some themes.

### Menu

- **New: open at a point.** `x-h-menu` accepts a variable holding `{ x, y }` coordinates, opens there without a trigger and writes `null` back when it closes.

### Notifications

- **Fixed: the last notification in a list kept a bottom border when an Alpine template followed it.** Same cause and fix as the list.

### New utility classes

- **`min-w-fit`, `min-w-min`, `min-w-max`, `max-w-fit`, `max-w-min` and `max-w-max`** are now shipped and documented.

## v3.5.1

A bugfix release for the Input Group. A read-only input or textarea inside a group no longer paints its own muted box over the group surface. The group now marks the read-only state with a dashed border instead. There are no breaking changes.

### Input Group

- **Fixed: a read-only control inside a group had a mismatched background.** The control now keeps the group surface, and the group shows a dashed border while its control is `readonly`, which stays visible on touch devices where no cursor is shown. No colors change, so buttons and tags in the addons look as before.

## v3.5.0

A release that adds an Audio Player component and makes `data-slot` a documented part of the public API. The player wraps a native `<audio>` element with a play/pause button, a seek slider and a time readout, the same controls the Bubble's audio attachment renders, in three variants. Every component marks its element, and the key elements it creates, with a `data-slot` value that tests, scripts and stylesheets can rely on, and every component page now lists these values. A new Testing page describes them. Thirteen elements that had no slot gain one, and two values are renamed to follow the naming scheme. It also adds a `data-type` attribute that tightens the spacing of a field group holding only checkboxes or only radios and a `fragment:error` event that the include directive dispatches when a fragment fails to load, and fixes the colors of a tag inside a tooltip, a Bubble audio player that showed no duration when its recording had loaded before Alpine started, and a required checkbox and a selectable tile that were marked invalid on page load before any submit. There are no breaking changes.

### Audio Player

- **New component.** A standalone player for a single audio source. The Bubble's audio attachment shares its mechanics.

### Data Slots

- **New: `data-slot` values are public API.** Every component page lists them in a new Data Slots table, and the new Testing page covers selecting and styling elements by them.
- **New: slots on elements that had none.** - Calendar, Inline Calendar, Split, Text, Pagination link label, Accordion, Expansion Panel trigger, Select's native input, Bubble's audio element and Lucide icons.
- **New: slots on the parts of the Bubble audio player.** `bubble-audio-play`, `bubble-audio-seek` and `bubble-audio-time` on the button, the seek slider and the time readout that `x-h-bubble-audio` creates.
- **Fixed: `x-h-input-group-text` sets `input-group-text`.** It set `label` before.
- **Fixed: `x-h-table-container` sets `table-container`.** It shared `table` before.

### Bubble

- **Fixed: the audio player showed `0:00 / 0:00` and could not seek when the recording's metadata had loaded before Alpine started.** An `<audio>` in the initial HTML often has its duration before a deferred Alpine runs the directive, which then waited for a `loadedmetadata` event that had already fired. The player now reads the duration and position from the element on initialization.

### Checkbox

- **Fixed: a required checkbox was filled red on page load.** It now shows the error after the user has toggled it or a submit was attempted, like the other controls, or immediately under a `data-validate="immediate"` ancestor. Setting `aria-invalid="true"` still shows it at once.

### Fieldset

- **New: `data-type` attribute on `x-h-field-group`.** With `checkbox` or `radio` it tightens the spacing between the fields of a group that contains only checkboxes or only radios.

### Include

- **New: `fragment:error` event.** `x-h-include` dispatches it on the element when the fragment could not be loaded. `event.detail` carries the `url`, the HTTP `status` of a non-200 response, and the `error`. It does not bubble, like `fragment:loaded`.

### Tag

- **Fixed: a tag inside a tooltip kept its regular colors.** It now uses a translucent background and the tooltip's text color.

### Tile

- **Fixed: a selectable tile wrapping a required checkbox or radio had a red border on page load.** It now follows the same validation timing as the control it wraps.

### Dependencies

- Bumped the required Alpine.js version to `^3.17.4`. Nothing in Harmonia changes with it, and Alpine has no breaking changes between 3.16.3 and 3.17.4.

### Coding agents

- **New: `data-slot` in the agent-readable skill.** Its conventions tell an agent to select Harmonia elements by `data-slot`, and every reference lists the component's values.

## v3.4.0

A release that makes a distant month or year quicker to reach in the calendar shared by the Date Picker, Date Time Picker, Inline Calendar and Slot Picker components. The month and the year in its header become buttons that swap the days for a grid of months or years. The Date Picker can also show its display format as the input's placeholder, buttons gain a disabled state that stays focusable, and labels can mark a required field with a red asterisk. It also fixes `min` and `max` dates that landed a day early in time zones west of UTC, could not be removed once set and did not stop the calendar's navigation, month and year buttons that skipped or repeated a month near its end, picker popovers that let `Tab` walk out of them, toggle buttons that did not announce their pressed state, a required select that showed its error at the wrong time, and selects, menus and time pickers whose `Escape` propagated outside them. There are no breaking changes.

### Date Picker

- **New: month and year selection.** The month and the year in the calendar header are now toggle buttons that show a grid of the twelve months or a scrollable list of years in place of the days, and a pick returns to the days. The back/forward year buttons now appear only with the year list, in place of the month buttons. The calendar is shared, so this applies equally to the date time picker, the inline calendar and the slot picker's date popover.
- **New: `data-aria-choose-month` and `data-aria-choose-year`.** They set the text after the month and the year in the new buttons' accessible names, `choose month` and `choose year` by default.
- **New: `placeholder` config key.** With `placeholder: true` the input shows the display format as its placeholder, in the locale's own letters, for example `mm/dd/yyyy`, `TT.MM.JJJJ` or `年/月/日`, and twice in range mode. A format with a month name keeps the input's own placeholder.
- **Fixed: `min` and `max` landed a day early west of UTC.** A `YYYY-MM-DD` bound was read as midnight UTC, so in the Americas a `max` of `2026-01-31` left January 31 unselectable and a `min` of `2026-01-01` let December 31 through. Both are now read as local days.
- **Fixed: a `min` or `max` removed from the config stayed in force.** A bound could be replaced by another date but never removed.
- **Fixed: the calendar could move past `min` and `max`.** The back/forward buttons and the arrow and page keys went on into months where every day was disabled, and a calendar with no value opened on the current month even outside the range. The buttons are now disabled at the `min` and `max` months, the keys stop at the `min` and `max` days, and a calendar with no value opens on the nearest month inside the range.
- **Fixed: the month and year buttons skipped or repeated a month.** From January 31 the next month button jumped to March, from March 31 the previous month button stayed in March, and from February 29 the next year button landed in March.
- **Fixed: `Tab` could skip the days.** After the month buttons moved to another month, the days could be left without a tab stop.
- **Fixed: `Tab` left an open picker.** The picker popovers are modal dialogs, but `Tab` moved focus out to the page behind them, and closing one after a pick or `Esc` dropped focus to the page. `Tab` and `Shift+Tab` now cycle within the open popover of the Date, Date Time, Month, Week and Time pickers and the Slot Picker's date dialog, which is now marked modal too. Closing it from inside returns focus to the control that opened it.

### Date Format

- **New: formatters expose `placeholder`.** The formatter from `$dateFormat.with` and `createDateFormatter` now carries its format as a typing hint in the locale's own letters, such as `mm/dd/yyyy`, or `undefined` for a format with a month name.

### Slot Picker

- **Fixed: `date`, `minDate` and `maxDate` landed a day early west of UTC.** A `YYYY-MM-DD` value was read as midnight UTC, so in the Americas a `date` of `2026-06-22` opened the picker on June 21. They are now read as local days.
- **Fixed: clearing `minDate` or `maxDate` left the date popover bounded.** The picker dropped the bound, but its calendar kept disabling the days beyond it.

### Month Picker

- **New: each month is announced with its full name and year.** The month cells now carry an accessible name such as "September 2026" rather than the abbreviation they show.

### Button

- **New: a disabled state that stays focusable.** A button with `aria-disabled="true"` looks disabled, without hover or press feedback, but stays in the tab order and is announced as unavailable. Unlike `disabled`, it still passes clicks to its handlers.
- **Fixed: a toggle button did not announce its pressed state.** A button with `data-toggled` now sets `aria-pressed` to match, unless the author has set `aria-pressed` already.

### Label

- **New: `data-indicator` attribute.** It shows a red asterisk before (`start`) or after (`end`) the label text. Inside a field it appears only while the field contains a `required` control.

### Select

- **Fixed: a required select showed its error at the wrong time.** A `checkValidity()` call flagged it before any interaction, without a red border, while closing its list empty flagged nothing. It now shows the error once its list has been closed or a submit was attempted, like the other controls, and a form reset clears it.
- **Fixed: `Escape` in the list also closed a surrounding dialog or sheet.** The `Escape` that closes the list no longer reaches the page. With the list closed, `Escape` passes through as before.

### Menu

- **Fixed: `Escape` in a menu also closed a surrounding dialog or sheet.** The `Escape` that closes a menu, a submenu or a menubar's open menu no longer reaches the page.

### Time Picker

- **Fixed: `Escape` in the popover also closed a surrounding dialog or sheet.** The same applies to the time column of the Date Time Picker, whose calendar already kept its `Escape`.

## v3.3.1

A bugfix release for the Calendar. The scrollbar inside the calendar body was moved to the calendar container, so the week and day view headers stay aligned with their columns when a scrollbar is part of the layout. The "+N more" popover missing regression is fixed and working. There are no breaking changes.

### Calendar

- **Fixed: the week and day view day headers drifted out of line with their columns.** Where a scrollbar takes room in the layout rather than overlaying it, it narrowed the day columns but not the header above them. The header, the all-day strip and the columns now share one scroll box with the header pinned to its top.
- **Fixed: the all-day strip's own scrollbar knocked its cells out of line with the day columns.** The strip now shows up to three events per day and moves the rest behind a "+N more" button, so it never scrolls, following the existing design.
- **Fixed: the "+N more" popover did not open for a calendar inside a shadow root.** It was attached to `document.body`, outside the tree that carries Harmonia's stylesheet, so it arrived unstyled and away from its button. It is now part of the calendar.
- **Fixed: clicking the "+N more" button a second time did not close the popover.** It now toggles, and closing it returns focus to the button.
- **Fixed: `Tab` walked out of the open "+N more" popover.** Past the last event it left the calendar altogether, and `Shift+Tab` reached the grid behind it. `Tab` and `Shift+Tab` now cycle within the popover, which is marked up as the modal dialog it behaves as.
- **Fixed: the "+N more" button did not read as something to click.** It is now outlined and spaced like the event pills beside it.

## v3.3.0

A release that lets a dialog draw a border between its body and its header and footer, so a scrolling list no longer appears to run underneath them. The card gains the same treatment from the other side: a `data-type="object"` mode that pulls its header and footer in against a table, a list or an iframe filling its flush content, and a tighter measure under a bordered header or over a bordered footer. It also gives the `import` and `export` icons a second name each, `upload` and `download`. Reaching for `data-icon="upload"` is the natural first try, and it used to render an empty icon with nothing to say why. There are no breaking changes.

### Card

- **New: the `data-type="object"` attribute.** A card whose flush content is a table, a list or an iframe can now set `data-type="object"` on `x-h-card`, and its header and footer sit closer to that content. The object brings its own edge, so the 24 the slots pay around prose reads as a gap there.
- **Fixed: a bordered header or footer paid too much against its line.** A `border-b` on `x-h-card-header` now tightens the header's bottom padding to 16 rather than leaving it at 24, and a `border-t` on `x-h-card-footer` tightens the footer to 12 on both sides of the line instead of only above it.

### Dialog

- **New: the header and the footer take a border.** A `border-b` on `x-h-dialog-header` or a `border-t` on `x-h-dialog-footer` now tightens that slot's own padding against the line, the way the card header already does, so the dialog's spacing no longer has to be restated alongside the border.

### Icon

- **New: the `upload` and `download` icon names.** `import` already draws an arrow rising out of a tray and `export` one descending into it, which is what most icon sets call upload and download, so those two names now resolve to the same glyphs. They are second names for the existing icons rather than new ones, so the pairs cannot drift apart, and the `Upload` and `Download` ESM constants ship with them.

## v3.2.0

A release that makes the Split layout's gutters keyboard operable. Each gutter is now a tab stop that moves with the arrow keys, `Shift` for a larger step and `Home` / `End` for the furthest position the two panels allow, and it announces itself as a separator with its orientation, its accessible name and the share of space it divides. The release also fixes a lock on the split being ignored when it is present from the start, a nested split inheriting the outer split's minimum and maximum, a panel with `data-collapse="true"` not collapsing at init, a gutterless panel reserving a gutter's width, a cancelled drag leaving its listeners behind, a stale edge shift after switching the gutter style, a panel dragged below its own border and padding nudging its siblings, and a collapsed panel counting as expanded after a drag that moved nothing. There are no breaking changes.

### Split

- **New: the gutter can be operated from the keyboard.** Every gutter is a tab stop. `Left` / `Right` in a horizontal split and `Up` / `Down` in a vertical one move it by 10 pixels, `Shift` with an arrow by 100, and `Home` / `End` move it as far as the two neighbouring panels' `data-min` and `data-max` allow. The keys and the pointer share one clamp, so neither can push a panel past its bounds. A locked gutter is skipped by `Tab` and ignores the keys.
- **New: the gutter is a full separator.** It carries `aria-orientation` across the split axis, `aria-valuenow`, `aria-valuemin` and `aria-valuemax` with the panel's share of the space it divides with the next one in percent, and an accessible name of "Resize panel" that the new `data-gutter-label` attribute on the panel overrides.
- **Fixed: `data-locked` on the split was ignored when present at init.** Alpine applies a bound `:data-locked` before the split starts, and the split only reacted to later changes, so a layout locked from the start still had live gutters. Turning a panel's own lock off under a locked split also re-enabled that gutter. The lock is now resolved from both attributes at init and on every change.
- **Fixed: a nested split inherited the outer split's minimum and maximum.** A panel of a vertical split inside a horizontal one matched the outer split's orientation too, so its `data-min` also became a minimum width. The panel rules now apply to the direct parent split only.
- **Fixed: `data-collapse="true"` did nothing at init.** The panel only collapsed when the attribute changed later. It now starts collapsed at its minimum size and expands back to its `data-size`.
- **Fixed: a gutterless panel still reserved a gutter's width.** The layout assumed a gutter between every pair of visible panels, so with `data-gutterless` the panel sizes added up to more than the container and flex shrinking squeezed them. Only the gutters actually rendered are subtracted now.
- **Fixed: a cancelled drag left its listeners on the gutter.** A pen or touch drag ended by the browser never received `pointerup`, so the move handler stayed attached and stacked up on later drags. `pointercancel` now ends the drag, and removing the panel mid-drag ends it too.
- **Fixed: switching `data-variant` at runtime left the border gutter's edge shift stale.** The reach of the wider drag target is measured again when the style changes, and the shift is cleared for the handle style.
- **Fixed: after a panel was added or removed, a dragged panel and its neighbour were reset differently.** The dragged panel went back to an equal share while the other returned to its `data-size`. Every panel now returns to its declared size on such a re-layout.
- **Fixed: a panel could be dragged below its own border and padding.** The layout asked for a size the browser cannot render and the leftover was shrunk out of the other panels, so closing one panel nudged a fixed panel beside it. A panel's minimum now includes its own border and padding.
- **Fixed: a drag that could not move a collapsed panel still counted as expanding it.** Pushing a collapsed panel's gutter further shut, or pressing `Home` on it, marked the panel expanded while `data-collapse` still read `true`, so clearing the attribute afterwards did nothing until the panel was collapsed again. Only a move that opens the panel clears its collapsed state now.

## v3.1.2

A bugfix release for the charts. A pie or doughnut slice label now shows the slice's share of the total instead of the raw value with a percent sign after it. There are no breaking changes.

### Chart

- **Fixed: a pie or doughnut slice label printed the raw value with a percent sign.** The label was only right when the values happened to add up to 100, so a ring with a single 336-hour slice read `336%`. It now shows the slice's share of the total, rounded to a whole percent and formatted for the user's locale, so the same ring reads `100%`. Slices under 5% still get no label, and the polar area chart keeps labelling its slices with their values.

## v3.1.1

A bugfix release for the Calendar. The week and day views now scroll down to the intended hour when the calendar was hidden while it rendered, for example behind `x-show`, in an inactive tab or in a closed dialog. With `scrollTo: "first-event"` the grid now opens just above the earliest event instead of a full hour before it, and an event continuing from an earlier day no longer anchors the grid at midnight. There are no breaking changes.

### Calendar

- **Fixed: the initial scroll of the week and day views was lost when the calendar rendered hidden.** The views scroll to the first event, the current time or 08:00 in a single animation frame after rendering. A calendar hidden at that moment, behind `x-show`, an inactive tab panel or a closed dialog, has no scroll box, so the browser clamped the scroll to 0 and the grid opened at midnight once revealed. The target is now kept until the calendar gets a layout box and applied on the reveal. Once applied it never re-runs, so a later resize leaves the user's own scroll position alone.
- **Fixed: the week and day views opened a full hour above the first event.** With `scrollTo: "first-event"` the grid now opens 8px above the earliest event, so it sits at the top of the grid with a small gap. The `now` anchor keeps its one hour lead-in.
- **Fixed: a timed event continuing from an earlier day anchored the grid at midnight.** An overnight or multi-day event renders from 00:00 on the days it continues into, and the `first-event` anchor took that as its start. An event now anchors the grid only on the day it starts, and a view that only holds the continuation falls back to the current time or 08:00.

## v3.1.0

A release that makes an interactive list valid HTML. An interactive item used to become a button itself, which left its `ul` with no list items and cost the list its announcement. The row control is now a real button or link inside the item, written with the new `x-h-list-item-button`. It also fixes a listbox and combobox bug where a list nested inside an option turned its own rows into options, and moves the listbox into a plugin of its own. It also repairs card and dialog padding around a slot behind an `x-if`, where the template Alpine leaves in place counted as the slot that never rendered, and lets a table header draw a top and bottom rule instead of a full outline. It ships the `mt-auto` utility class along with the half steps of the padding and gap scales. There are breaking changes to interactive lists and to registering the listbox by hand.

### List

- **Breaking: the `interactive` modifier on `x-h-list-item` is removed.** It set `role="button"` on the `li`, leaving the `ul` with no list items. To migrate, wrap the row's content in a `button` or `a` carrying `x-h-list-item-button`, move `@click` and any layout classes onto it, and replace `aria-selected` on the item with `aria-current` on the control. Options and plain lists are unaffected.
- **New: `x-h-list-item-button`.** The control that makes a list interactive. It fills the row and takes its padding, so the clickable area matches the highlight, and an action button beside it keeps its own hover instead of lighting up the row.
- **New: `x-h-list` sets `role="list"`.** A `ul` loses its list semantics in Safari once the bullets are removed, taking the item count with it.
- **Fixed: a list nested inside a listbox or combobox option turned its rows into options of that popup.** The lookup walked the whole ancestor chain, so the arrow keys, `Home`, `End`, typeahead and the tab stop moved onto rows that were not options. It now stops at the enclosing list item.

### Listbox

- **Breaking: the listbox is a plugin of its own**, no longer riding along with the list plugin. Only affects ESM consumers registering components one by one: add `Alpine.plugin(Listbox)` beside `Alpine.plugin(List)`. `registerComponents` and the CDN bundle need no change.

### Card

- **Fixed: a slot behind an `x-if` cost the slot beside it its padding.** Alpine leaves the `<template>` in the card, and that sibling still counted when a slot looked for the card's edges and for its neighbours, so a header above conditional content sat against the card's bottom edge. A template from `x-if` or `x-for` is no longer counted as a slot.

### Dialog

- **Fixed: a dialog header pays the padding under it when nothing renders after it.** It left that side to the body below, so a dialog whose body is behind an `x-if` had its title against the bottom edge. The gap between a header and a footer now survives a template between them too.

### Table

- **New: the header border can be horizontal only.** `data-bordered="horizontal"` on `x-h-table-header` draws a rule above and below the head row and nothing down its sides, for a header separated from the rest of the table rather than boxed in. `data-bordered="true"` still draws the full outline.

### New utility classes

- **`mt-auto`** pushes an element to the bottom of a flex column, the way `ml-auto` and `mr-auto` push along a row. The auto margins previously covered only the horizontal sides.
- **`p-1.5`, `px-1.5`, `px-2.5`, `py-0.5` and `py-1.5`**, the half steps of the padding scale, for the tighter spacing the components themselves use. There is no half step on the single sides.
- **`gap-0.5` and `gap-1.5`**, the same half steps for the all-round gap. There are no `gap-x` or `gap-y` half steps.

## v3.0.0

A release that adds the Combobox component and brings drag and drop to the Calendar and the Slot Picker. Calendar events can be rescheduled by dragging them to another time or day, and slot picker slots can be reordered within a day or moved to another day, in both cases with the change proposed through an event and applied by the consumer. Notifications can now play a sound, a built-in chime or an audio file, per notification or as an overlay-wide default, and the new Native Notifications utility, also available as `$notifications.native`, wraps the browser's Notification API for messages shown by the operating system. The Dialog gains a fullscreen mode that fills the viewport, together with a content slot that scrolls the body while the header and the footer stay in place, and moves its padding onto that slot and its neighbours, which is a breaking change for dialog bodies that are not wrapped in the new slot. It also keeps focus inside itself while it is open, like the Backdrop now does. The Card moves its padding the same way, onto its header, content and footer, which is a breaking change for content placed straight in a card, and gains a modifier that lets a table or a list span the card from edge to edge. The Button Group can now hold a single choice, which turns a row of buttons into a segmented control that is announced as a set of options and navigated with the arrow keys. It also draws the dividers between its buttons itself rather than relying on the `outline` variant's border, which retires `x-h-button-group-separator` as a breaking change, gains a borderless mode for a group that fills a card, and no longer overwrites a `role` set on the group. It also completes the viewport height utilities, repairs keyboard navigation in a listbox whose options change, and stops a long line of code from escaping its block. The Sidebar now separates navigation from everything else it can hold, a breaking change for navigation sidebars. A destination is written as `x-h-sidebar-menu-nav`, which announces the active entry with `aria-current="page"`, while `x-h-sidebar-menu-button` makes no navigation claim and leaves `aria-current` to the author. The Chip becomes a container holding its own buttons, a breaking change that retires the button it used to be applied to: a dismissible chip was a button with another control inside it, which is invalid markup and left its close button reachable by `Tab` but impossible to activate. The Tabs take the same shape as a breaking change for every tab. Each tab now lives in an `x-h-tab-item` wrapper that draws its surface, and a tab action is a real button beside the tab instead of a span inside it, which also lifts the one-action limit, so a tab can pair a close button with a menu trigger. The Avatar becomes a control on an `a` element as well as on a `button`, and a button avatar no longer submits the form around it. The Backdrop now keeps focus inside itself while it is open, and the Expansion Panel's generated triggers no longer share a single id. The release fixes single mode in the Accordion and makes accordion item ids dynamic: items written without an explicit id all shared the same empty id, so an accordion in single mode never collapsed the previously open section. The item id is now evaluated as an Alpine expression, which is a breaking change for hard-coded ids but lets items rendered with `x-for` take their id from the iterated data. The Range's `input` and `change` events now carry their value in `event.detail.value` rather than as the whole detail, a breaking change that aligns them with every other component's change event. And components that hold their bound value themselves, among them the Rating, the single choice Button Group, the Inline Calendar and the Menu's checkbox and radio items, now reject `x-model`'s event modifiers with a console error, since `.lazy` used to silently corrupt the bound value. And the date grid shared by the Date Picker, the Datetime Picker, the Inline Calendar and the Slot Picker now starts keyboard navigation from the visibly focused day instead of the 1st of the month.

### Combobox

- **New component.** A list of options belonging to a text field, filtered as the user types. It is the pattern behind a search field, an autocomplete and a command palette.

### Calendar

- **New: events can be rescheduled by drag and drop.** Opt in to let users drag a timed event to a new time or day in the week and day views (the start time snaps to a configurable minute step and the duration is kept), move all-day pills between days, and change an event's day in the month view. Dropping never changes the calendar's data directly: the proposed change is dispatched as an event for the consumer to apply. Individual events can opt out, and every event stays reachable by keyboard, since dragging is a pointer-only convenience.
- **Fixed: `x-model.lazy` corrupted the bound value of an inline calendar.** The modifier makes Alpine listen for `change`, and the calendar's own `change` event made that listener write the event's detail object over the date string the calendar had just stored. The modifier also silently broke the model-to-view sync, since the model expression was read from the literal `x-model` attribute name. The event modifiers (`.lazy`, `.change`, `.blur`, `.enter`) are now rejected with a console error, the model always updates immediately, and a model bound with any other modifier stays in sync.

### Slot Picker

- **New: slots can be reordered and moved between days by drag and drop.** Opt in to let users drag a slot within its day to reorder it or onto another visible day to move it. While dragging, a half-transparent copy of the slot follows the pointer and the other slots part to show where it will land. Dropping never changes the picker's data directly: the proposed change is dispatched as an event for the consumer to apply. Individual slots can opt out, and unavailable slots never drag.

### Notifications

- **New: a notification can play a sound.** The `sound` argument on `$notifications.add` plays a built-in chime, a custom audio file or nothing, and the overlay's new `data-sound` attribute sets the default for every notification.
- **New: native notifications.** New utility functions, also exposed as `$notifications.native`, wrap the browser's Notification API with an availability check, permission inspection and request, and a show function that passes the standard options through.

### Dialog

- **New: fullscreen mode.** A dialog can now fill the entire viewport instead of sitting centered at a capped width, which suits long forms and multi-step tasks, especially on small screens. It is switched on with `data-fullscreen` and can be bound to an expression, so the same dialog can change modes at runtime. The new `x-h-dialog-content` slot marks the body of a dialog as the only scrolling part, keeping the header and the footer in place while the content scrolls between them.
- **New: focus stays inside an open dialog and returns to the opener when it closes.** `Tab` and `Shift+Tab` used to walk straight out of the dialog into the page behind it, which is invisible to the eye but fully reachable by keyboard, and closing dropped focus at the top of the document instead of returning it to the control that opened it. Where focus lands when a dialog opens is unchanged, and dismissal, including `Esc`, is still wired up by the consumer.
- **Breaking: the dialog surface no longer has padding of its own.** The header, the body and the footer now pad themselves, so a body that is not wrapped in `x-h-dialog-content` reaches the edges of the dialog. To migrate, wrap it: `<div x-h-dialog-content>` around whatever sits between the header and the footer, carrying over the classes it already had. A dialog laid out only from a header and a footer needs no change and looks exactly as before. Two things get easier in return. A focused control inside a scrolling body no longer has its focus ring clipped at the left and right edges, because the padding is now inside the scrolling area instead of outside it. And content that should span the full width, a calendar, a table or a list, is now a matter of the new `flush` modifier on the body (`x-h-dialog-content.flush`) instead of cancelling the surface padding with `p-0!` and re-adding it to every other part by hand.

### Card

- **Breaking: the card surface no longer has padding of its own.** The header, the content and the footer now pad themselves, so anything placed straight in a card reaches its edges. To migrate, wrap what should stay inset in `x-h-card-content`, carrying over the classes it already had. A card built from the header, content and footer slots needs no change and looks exactly as before, in every combination of the three. What gets easier is the case the card was worst at: a table, a list or a calendar that should span the full width of the card is now the new `flush` modifier on the content (`x-h-card-content.flush`), or simply a direct child of the card, instead of cancelling the surface padding with `p-0!` and putting it back on every other part by hand.

### Button Group

- **New: a button group can hold a single choice.** Binding an `x-model` turns the buttons into mutually exclusive options, the segmented control used for something like a view mode or a color scheme. The group is announced as a set of options, is a single tab stop, and is navigated with the arrow keys. A group without an `x-model` is unchanged.
- **New: `data-borderless`.** Removes the border around the group and squares its corners, keeping the dividers between the buttons. For a group that fills a card, so the card's own border and radius are the only ones on show.
- **New: the group draws the dividers between its buttons.** They used to be a side effect of the `outline` variant's border, so a group of `transparent`, `default` or `primary` buttons had none and the buttons ran together. Groups of `outline` buttons look exactly as before.
- **Breaking: `x-h-button-group-separator` is removed.** The group now draws the dividers itself, so the directive has nothing left to do. To migrate, delete the `<div x-h-button-group-separator></div>` elements from your button groups. The divider appears in their place on its own.
- **Fixed: a `role` set on the group was overwritten.** The group wrote `role="group"` over whatever the author had put there, unlike `x-h-tile-group`, which keeps a role you set. A role set by the author is now left alone.
- **`x-model`'s event modifiers are rejected with a console error.** `.lazy` made Alpine's own listener write the `change` event's `{ value }` detail object over the value the group had just stored. The event modifiers (`.lazy`, `.change`, `.blur`, `.enter`) have nothing to defer on a single choice, the model always updates immediately.

### Range

- **Breaking: the `input` and `change` events now carry their value in `event.detail.value`.** They used to put the raw value in `event.detail`, unlike every other component, whose change events report `event.detail.value`. To migrate, read `$event.detail.value` instead of `$event.detail` in `@input` and `@change` handlers.
- **`x-model`'s event modifiers are rejected with a console error.** `.lazy`, `.change`, `.blur` and `.enter` have nothing to defer on a slider, the model always updates immediately.

### Rating

- **Fixed: `x-model.lazy` corrupted the bound value.** The modifier makes Alpine listen for `change`, and the rating's own `change` event made that listener write the event's `{ value }` detail object over the number the rating had just stored. The event modifiers (`.lazy`, `.change`, `.blur`, `.enter`) have nothing to defer on a rating, so they are now rejected with a console error, the model always updates immediately.

### Menu

- **Fixed: `x-model.lazy` corrupted the bound state of a checkbox or radio item.** The modifier makes Alpine listen for `change`, and the item's own `change` event made that listener write `undefined` over the value the item had just stored. The event modifiers (`.lazy`, `.change`, `.blur`, `.enter`) are now rejected with a console error, the model always updates immediately.

### Date Picker

- **Fixed: a modifier on the popup's `x-model` silently broke the model-to-view sync.** The model expression was read from the literal `x-model` attribute, which does not exist when the attribute name carries a modifier such as `.fill`. The expression is now found whatever the modifiers.
- **Fixed: the first key press in a freshly opened calendar acted from the 1st of the month, not from today.** When the calendar opened with nothing selected, the visible focus landed on today's cell, but the keyboard handler based itself on the 1st of the month, so the first arrow press jumped focus there instead of moving one day from today, and pressing `Enter` straight away selected the 1st rather than the day that looked focused. Navigation now starts from the cell that actually holds focus. The date grid is shared, so the fix applies equally to the datetime picker, the inline calendar and the slot picker.

### Dark Mode

- **New: a `light` area can be nested inside a `dark` page or container, not just the other way around.** The `dark` class already let you scope dark mode to part of an otherwise light page by adding it to a container element. The `light` class now does the same for a light area inside a dark page, so either scheme can sit inside the other.

### Theme

- **New: color scheme listeners also receive the selected mode.** A listener registered with `addColorSchemeListener` used to be told only the scheme being applied, `light` or `dark`, so an `auto` selection was indistinguishable from whichever scheme the system resolved it to. The selected mode now arrives as a second argument, `light`, `dark` or `auto`, which is what a light/dark/auto control needs in order to show the right option. Listeners that take a single argument are unaffected.
- **Fixed: the system color scheme listener was never detached.** `window.matchMedia()` returns a new object on every call, so the code meant to remove the auto-mode handler was removing it from a freshly created object rather than from the one that held it. An explicit `light` or `dark` choice was therefore overridden the next time the system scheme flipped, even though the saved mode still said otherwise, and selecting `auto` repeatedly stacked handlers so a single flip notified every listener once per selection.
- **Fixed: `auto` was saved after the listeners ran.** A listener that called `getColorScheme()` while handling a switch to `auto` saw the mode being replaced rather than the new one, and only in the document that made the change, since every other frame saw the new value. The `light` and `dark` paths already saved before notifying, and `auto` now matches them.

### New utility classes

- **`min-h-screen`, `min-h-dvh`, `min-h-lvh` and `min-h-svh`** are now shipped and documented, setting a minimum height of the screen size or of the dynamic, large or small viewport height. They complete the `min-h` family, which previously stopped at `min-h-0` and the fixed sizes `min-h-1` to `min-h-12`.
- **`z-20`** joins the shipped z-index utilities, filling the gap between `z-10` and `z-50`.

### Accordion

- **Breaking: the accordion item id is now evaluated as an Alpine expression.** `x-h-accordion-item` and the optional default-expanded id on `x-h-accordion.single` used to take their value as a literal string. Both are now evaluated, matching `x-h-accordion-trigger`. To migrate, quote hard-coded ids, so `x-h-accordion-item="itemId1"` becomes `x-h-accordion-item="'itemId1'"` and `x-h-accordion.single="itemId2"` becomes `x-h-accordion.single="'itemId2'"`. This enables `x-h-accordion-item="entry.id"` inside an `x-for`, which previously gave every row the same literal id and broke single mode.
- **Fixed: single mode never collapsed the previously open item.** Items written without an id all received the empty string as their id instead of a generated one, so the single-mode bookkeeping could not tell them apart and every clicked section stayed open. The same empty id also produced an empty `id` on every trigger button and an empty `aria-labelledby` on every content region, leaving the panels without an accessible name. Items without an id now each get a unique generated one.

### Expansion Panel

- **Fixed: every trigger button had the literal id `undefined`.** The generated buttons all shared that duplicate id instead of getting one of their own. Each button now gets a unique id, derived as `<item id>-trigger` when the panel item has an `id` attribute and generated otherwise.
- **Fixed: the trigger's `aria-controls` did not point at the content.** It referenced the panel item wrapper when the item had an `id` attribute, and a nonexistent id otherwise. The content region now carries its own id (`<item id>-content` when the item has an `id` attribute, generated otherwise), `aria-controls` points at it, and the content names itself after its trigger with `aria-labelledby`, which it previously lacked entirely.

### List

- **New: `x-h-list-secondary`.** A slot for the supporting text in a list item, the preview under a subject or the timestamp beside a name. It plays the text down the way a muted foreground class does, and follows the row into its selected state, where it switches to the selected foreground at a lower opacity so it stays readable while remaining quieter than the rest of the item.

### Listbox

- **Fixed: a listbox whose options changed fell out of the tab order for good.** The tab stop was handed to an option once, when the listbox first mounted, and every option is otherwise unreachable by design. Rendering the options from a filtered list therefore broke the component the first time the filter ran: the replacement options all arrived unreachable, no stop was ever restored, and because the key handling hangs off that stop the arrow keys, `Home`, `End`, typeahead and `Enter` all went dead with no visible sign. Clearing the filter did not bring it back. A listbox that starts out empty, which is what a search result list does, was never reachable at all. The stop is now re-established whenever the options change.

### Sidebar

- **Breaking: a navigation destination is now `x-h-sidebar-menu-nav`.** A menu button used to receive `aria-current="page"` whenever it was marked `data-active="true"`, on the assumption that the sidebar is the page's navigation. That is wrong for an active button that marks a selected filter, a menu trigger or anything else that is not the current page. The sidebar now has two menu button directives sharing one look and behaviour. `x-h-sidebar-menu-nav` announces the active destination with `aria-current="page"`, while `x-h-sidebar-menu-button` never touches `aria-current` and leaves it entirely to the author. The `data-slot` now says which one an element is, too. A nav carries `sidebar-menu-nav`, and a button or a nav inside a `x-h-sidebar-menu-sub` carries `sidebar-menu-sub-button` or `sidebar-menu-sub-nav` instead of the `sidebar-menu-button` every variant used to get. To migrate, write `x-h-sidebar-menu-nav` on the buttons and links that mark the current destination, keep every other menu button as it is, and update tests or CSS selecting on `data-slot=sidebar-menu-button` for the renamed elements.
- **New: a header item can be interactive.** Writing `x-h-sidebar-header-item` on a `<button>` or an `<a>` used to throw, so a logo row that links home, or a brand row that opens a popover, had to be a menu button and take on its hover, active and current page states to be clickable. The tag now decides: a button or a link gets a pointer cursor and the same focus ring as a menu button, and any other element stays the plain title row it has always been.
- **Fixed: a collapsible group or menu item collapsed from outside kept reporting itself as expanded.** `aria-expanded` was written once when the label mounted and then only from its own click handler, so binding the collapsed state to an expression and changing it elsewhere left the attribute behind. The content hid correctly while a screen reader was still told the section was open, and the collapse arrow, which turns off that attribute, went on pointing the wrong way. It now follows the state however the state changes.

### Backdrop

- **New: focus stays inside an open backdrop and returns to the opener when it closes.** `Tab` and `Shift+Tab` used to walk straight out of the scrim into the page behind it, which is invisible to the eye but fully reachable by keyboard, and closing dropped focus at the top of the document instead of returning it to the control that opened it. The backdrop remains a scrim rather than a dialog and still sets no `role` or `aria-modal` of its own.

### Text

- **Fixed: a long line in a code block painted outside the block.** The `code` modifier prevents wrapping, but nothing contained the result, so a line wider than the block spilled its text across whatever sat to the right, on the page background rather than the block's own. On a page that scrolls as a document it also widened the page itself, which on a phone pushed fixed overlays partly off screen. A code block now scrolls horizontally instead, so the line stays inside it and remains reachable.

### Chip

- **Breaking: a chip is now a container holding its own buttons.** `x-h-chip` used to go on a `<button>`, which left a dismissible chip as a button with another control inside it. A `<button>` may not contain interactive content, and the invalid markup had real consequences: the close was a `<span>` carrying `role="button"` and a tab stop, so `Tab` reached it while `Enter` and `Space` did nothing at all, leaving a keyboard or screen reader user able to reach the close and never dismiss the chip. Its click also had to be stopped from reaching the chip around it, and the chip's hover state had to exclude it selector by selector. The chip is now a plain container, and each control inside it is a real button, so all of that goes away and keyboard operability, `disabled` and focus come from the elements themselves. To migrate, put `x-h-chip` on a `<div>`, a `<span>` or whatever non-interactive element suits the surrounding markup, move the clickable part onto a `<button x-h-chip-button>` inside it along with everything about the interaction (`@click`, `aria-pressed`, `disabled`), and leave `data-variant` on the chip, which still paints the pill. A chip that is only a label needs no button at all and is no longer announced as one. `x-h-chip-close` moves from a `<span>` to a `<button>` and keeps its required `aria-label` or `aria-labelledby`. Two smaller consequences: pointing at a dismissible chip now highlights the half under the pointer rather than the whole pill, and a label that has to be cut short takes a `truncate` class of its own, since only the element holding the text can end it with an ellipsis. A chip whose button opens a popover keeps the panel inside the chip, after that button.

### Tabs

- **Breaking: every tab now lives in an x-h-tab-item wrapper, and a tab action is a real button beside the tab.** `x-h-tab-action` used to go on a `<span>` inside the tab's own `<button>`. A button may not contain interactive content, and the invalid markup needed a stack of workarounds. The span carried `role="button"` and a copied tab stop, `Enter` and `Space` had to be rerouted to a synthetic click because a span has no native activation, and that click had to be stopped from also selecting the tab around it. Every tab is now wrapped in a required `x-h-tab-item`, a non-interactive element that draws the tab's surface, and each action is a real `<button>` beside the tab inside it, so all of that goes away and keyboard operability, `disabled` and focus come from the elements themselves. To migrate, wrap every `<button x-h-tab>` in a `<div x-h-tab-item>` and, where a tab has an action, move the `<span x-h-tab-action>` out of the tab button and rewrite it as a `<button x-h-tab-action>` beside it, keeping its required `aria-label` or `aria-labelledby`. Its `@click` no longer needs anything to keep it from selecting the tab. The one-action limit is gone, so a tab can hold a close button next to a menu or popover trigger, whose panel goes inside the item after the actions. An item with no actions looks exactly like one that never had any, so a list rendered with `x-for` wraps every tab the same way and gates the action with `<template x-if>`. One behavioural consequence, the actions of a disabled tab are dimmed with the rest of the tab but stay operable unless disabled themselves, so an unavailable tab can still be closed.

### Avatar

- **New: an avatar can be a link.** `x-h-avatar` already became a control on a `<button>` and now does the same on an `<a>`, so an avatar that leads somewhere is a real link rather than a plain avatar wrapped in one. On any other tag it stays plain and is never given a role or a `tabindex` it cannot honor.
- **Fixed: a button avatar submitted the form around it.** No `type` was ever set, so a `<button x-h-avatar>` fell back to the browser's `submit` default. It now gets `type="button"` unless the author has set a type.

### Docs and tooling

- **The Claude Code plugin marketplace is renamed from `harmonia` to `codbex`.** The plugin now installs as `harmonia@codbex` rather than `harmonia@harmonia`, so the identifier reads as the Harmonia plugin from codbex. A marketplace name cannot be aliased the way a plugin name can, so an existing install has to be replaced. Run `/plugin marketplace remove harmonia`, then `/plugin marketplace add codbex/harmonia` and `/plugin install harmonia@codbex`.

## v2.14.2

A bugfix release for the Number Input and the One-Time Password Input. A Number Input entry the browser cannot represent yet is no longer wiped mid-typing, and a separator keystroke the browser drops now marks the input as invalid instead of letting the digits silently merge into a different number. Mobile keyboards get a decimal key, and the step controls respect `min` and `max` with `step="any"`. The One-Time Password Input now refills its cells when the bound model is set externally. There are no breaking changes.

### Number Input

- **Fixed: an entry the browser could not represent yet was wiped mid-typing.** With `x-model.number` bound, a keystroke that put the field into an in-progress state, for example a decimal separator the browser's region settings reject, made the input report an empty value. The immediate model writeback then wrote the empty value back, and the browser discarded the visible text, so the whole entry disappeared under the user's cursor. The sync is now skipped while the focused field holds such an entry, the text survives, and the model stays `null` until the entry becomes a valid number, matching what a plain form would receive. Binding a model is now documented on the component page.
- **New: a dropped decimal separator keystroke marks the input as invalid.** When the browser's region settings do not accept the typed separator, the keystroke is dropped without any signal, so typing `123,5` on a browser expecting dots silently became `1235`. The component now detects the dropped keystroke and reports it through native custom validity, which shows the invalid styling and blocks form submission until the entry is revised. Grouping separators are treated the same way, and `data-invalid-label` overrides the message.
- **Fixed: decimals could not be typed on iOS.** The input now defaults to `inputmode="decimal"`, whose keypad includes the region's decimal separator key. The previous `numeric` keypad has no separator key on iOS at all. An author-set `inputmode` still wins.
- **Fixed: the step controls ignored `min` and `max` when `step` is `any`.** The manual stepping used for `step="any"` now clamps to the bounds, like native stepping does for regular steps.
- **Fixed: the increase button carried no `data-slot`.** The `step-up-trigger` slot was set on the decrease button instead, which already had `step-down-trigger`. Both buttons now expose their own hooks.

### One-Time Password Input

- **Fixed: setting the bound model externally never updated the cells.** The model was resolved once before the inner input's `x-model` had initialized, so the external direction was dead. The hidden input followed the model while the visible cells kept the old digits, most visibly when an app cleared the code after a rejected attempt and the stale digits stayed on screen. The cells now follow every external model write, as the documented model contract promises.

## v2.14.1

A bugfix release that makes the Time Picker follow programmatic model writes, completing the v2.14.0 fix that only covered clearing. There are no breaking changes.

### Time Picker

- **Fixed: setting the bound model programmatically did not update the popup selection.** Only the input text followed the model, while the popup kept its previous selection. Opening it showed the old time (or nothing) highlighted instead of the model's value, changing a single part was silently dropped because the selection never became complete, and once it was complete a pick recombined with the stale leftover parts, writing a time mixed from two values. The popup now re-reads the model on every write, so the selection always matches what the input shows.

## v2.14.0

A release that makes picker values deselectable and makes the Select follow its bound model. Emptying a date picker's input now clears the value instead of erroring, the already selected day, month or week can be clicked again to deselect it, and clearing a picker programmatically no longer leaves stale state behind. The Select's mode now tracks the model's type instead of being read once at init, so a property that only becomes an array after mount still gets a multiple select, and programmatic writes to the bound property are reflected without user interaction. The Badge indicator is no longer cut off in WebKit browsers, its gap is now drawn as a surface-colored ring. There are no breaking changes.

### Select

- **Fixed: a select whose bound model was not yet an array locked into single mode and could corrupt the model.** The mode was read once at init, so a reusable dialog whose record starts empty never became a multiple select even after the property was set to an array, the trigger and the checkmarks never reflected the new values, and a toggle then ran the single-select path, replacing the bound array with a plain string. The mode now follows the model's type, and any programmatic write to the bound property repaints the trigger, the checkmarks and the validity state immediately.

### Date Picker

- **New: deleting the input text clears the value.** Committing an emptied input used to be rejected with a console error, leaving the input blank while the model kept the old date and a stuck validation message blocked native `required` reporting. It now clears the model, and in range mode both ends are unset.
- **New: clicking the already selected day deselects it and clears the value.** Single date mode only, a re-click in range mode keeps starting a new range. Works with `Enter` and `Space` too.
- **Fixed: clearing the bound model programmatically left a stale "not a valid date" message**, so native validation could not report the now empty required field.

### Badge

- **Fixed: the badge indicator was cut off at its host's edge in WebKit browsers (Safari, GNOME Web).** WebKit limits a clip-path to the element's own bounds, so the cut-out that carved the gap around the indicator also discarded everything the indicator painted outside its host. The gap is now a ring painted in the surface color behind the indicator. It follows the surface automatically inside sidebars, toolbars, cards, popovers, muted tiles and the bottom navigation, including hover and active states of sidebar menu buttons and bottom navigation links, and the `--badge-ring` CSS variable overrides it on surfaces the detection does not cover.

### Datetime Picker

- **New: clicking the selected day deselects it.** The model returns to an empty string until a day is picked again, matching the existing `Backspace` segment clearing.

### Inline Calendar

- **New: clicking the selected day deselects it and writes an empty model.** The `change` event's `detail.date` is `undefined` after a deselect.

### Month Picker

- **New: clicking the already selected month deselects it and clears the value.** Deleting the input text has always cleared the value too, and is now documented.

### Week Picker

- **New: clicking the already selected week deselects it and clears the value.** Deleting the input text has always cleared the value too, and is now documented.

### Time Picker

- **Fixed: clearing the bound model left the popup stale.** The old hour and minute stayed highlighted with the OK button enabled, and the next pick recombined the stale parts into a full time. A cleared model now resets the selection.

## v2.13.0

A release that makes the Tabs show where they overflow. The tab list now fades the edge that hides more tabs and keeps the selected tab in view, and the fade mask utilities behind it now take a size. It also fixes two multiple-select bugs, where deselecting an option corrupted the bound array and selecting one did not update the trigger, and makes closing animations across the library robust, so they can no longer swallow clicks or leave an invisible layer stuck over the page. There is a breaking change to the fade utility class names.

### Tabs

- **New: the tab list shows where it overflows.** When the tabs outgrow their list, the edge that hides more tabs fades out, updating as the list scrolls or resizes. The selected tab is also brought into view automatically, both when it first renders and when the selection changes.

### Masks

- **Breaking: the fade utilities take a size, and the bare names are gone.** `fade-x`, `fade-y`, `fade-t`, `fade-b`, `fade-l` and `fade-r` no longer exist. Each class now ends with a size on the spacing scale, shipped in `2`, `4` and `8` (a 0.5rem, 1rem or 2rem fade). To migrate, append `-2` to the old name, so `fade-x` becomes `fade-x-2` with the exact same 0.5rem fade.

### Select

- **Fixed: deselecting an option of a multiple select corrupted the bound array.** Instead of removing the value, each deselect pushed a nested one-element array into the model, so the array never shrank and anything gating on its length kept firing.
- **Fixed: selecting an option of a multiple select did not update the trigger.** No `change` event was dispatched on select, so the trigger label and the validity state only caught up on the next deselect.

### Closing animations

- **Fixed: a closing overlay or popup could swallow clicks or get stuck invisible.** While a close animation ran, the element kept intercepting pointer events, so a click right after closing a dialog hit the still-fading overlay instead of the page. The class that hides the element was also only restored by the browser's `transitionend` event, which is not guaranteed to arrive (an interrupted animation or a hidden tab can drop it), leaving an invisible layer covering the page. And reopening during the fade could leave the element stuck hidden while its state said open. Closing now turns off pointer events immediately, a fallback finishes the close when the event never comes, and reopening mid-fade recovers cleanly. This applies to the dialog overlay, backdrop, sheet, menu, popover, select, the date and time pickers, tooltip, accordion and notifications.

## v2.12.0

An accessibility release for the Select. Its trigger is now a real button that can be named and referenced, the options moved into their own `x-h-select-list` so the search no longer sits inside the listbox, and the native input is no longer `display:none`, which is what stopped a `required` select from ever reporting itself. It also ships the `hidden!` and `tracking-tight` utility classes. There are breaking changes to the select's markup.

### Select

- **Breaking: the options must now be wrapped in `x-h-select-list`.** The popup keeps the positioning and the chrome, and the new element inside it is the `listbox` and the scroll container. That is what lets an `x-h-select-search` sit above it as a sibling instead of inside the listbox, where it was an invalid child that screen readers could not account for. It also means the search stays visible while the options scroll under it. To migrate, wrap everything inside `x-h-select-content` other than the search in a `x-h-select-list`.

```html
<!-- Before -->
<div x-h-select-content>
  <div x-h-select-search></div>
  <div x-h-select-option="'Apple'" data-value="apple"></div>
</div>

<!-- After -->
<div x-h-select-content>
  <div x-h-select-search></div>
  <div x-h-select-list>
    <div x-h-select-option="'Apple'" data-value="apple"></div>
  </div>
</div>
```

- **Breaking: the trigger is a `button` instead of a `span`.** It is generated, so no markup changes, but a stylesheet selecting it by tag name has to select `[data-slot="select-input"]` instead. Being a button makes it labelable, so a `<label for="...">` pointing at `data-id` now both names it and opens the list when clicked, and it drops the `tabindex` it needed as a span.
- **Breaking: the search's combobox semantics moved onto its input.** `role="combobox"`, `aria-expanded`, `aria-controls`, `aria-haspopup` and `aria-autocomplete` were on the wrapper element, which is neither focusable nor an input - the row itself is now a plain container. The generated input also has its own `data-slot="select-search-input"` rather than reusing the trigger's `select-input`, so a query for the trigger no longer finds the search first.
- **Breaking: `data-id` on `x-h-select-input` is back**, and it sets the id of the generated trigger so the trigger can be referenced by a `<label for>` or reached programmatically. It is unrelated to the input's own `id`, which is left alone.
- **Fixed: the select could not be given an accessible name.** The native input is kept out of the accessibility tree, so an `aria-label` or `aria-labelledby` written on it did nothing, and outside an `x-h-field` the trigger had no name at all. Both attributes are now applied to the trigger, with a field label as the fallback. `disabled`, `required` and `aria-invalid` are mirrored there too, so the select is announced as disabled, required or invalid.
- **Fixed: a `required` select silently blocked form submission.** The native input was `display:none`, so the browser could not focus it to report the failed constraint and `:user-invalid` could never match. It is now visually hidden while still rendered, out of the tab order and the accessibility tree, so native validation behaves like every other control and the invalid styling appears after a submit attempt.
- **Fixed: a disabled select could still be opened from the keyboard.** Disabling the input only removed pointer events, leaving the trigger focusable and operable with Enter. The trigger is now disabled with it.
- **Fixed: an unnamed select left `aria-labelledby="undefined"` on the listbox**, pointing it at an id that cannot exist.
- **Fixed: `x-h-select-group` was not exposed as a group.** It carried an `aria-labelledby` on an element with no role, so the listbox owned a generic element and the group's label was dropped.
- **Fixed: a multiple select did not announce itself as one.** The listbox now carries `aria-multiselectable`.
- **Fixed: the search input had no accessible name.** It is named "Search" by default, overridable with an `aria-label` on the `x-h-select-search` element.

### New utility classes

- **`hidden!`**, the `!important` form of `hidden`, for when a `display` rule cannot be outranked otherwise.
- **`tracking-tight`**, tightening the letter spacing to `--tracking-tight`.

## v2.11.1

A bugfix release that fixes the Badge Indicator's cut-out inside a dialog or any other scaled container, and lets a Sidebar menu button or header item truncate a label split across two lines. There are no breaking changes.

### Badge

- **Fixed: the indicator's cut-out sat slightly off the indicator inside a dialog.** The gap was measured from client rectangles, which an ancestor's `transform` scales, while the cut-out is drawn in the host's untransformed coordinates - so a panel opening at `scale(0.95)` measured 5% small, and no resize followed to correct it. The geometry now comes from the layout box, which no transform touches.

### Sidebar

- **Fixed: a menu button or header item could not truncate a label wrapped in an element.** Wrapping two lines in a `div` left it at the flex default of `min-width: auto`, so it refused to shrink and the text ran past the button's edge without an ellipsis, pushing an `x-h-sidebar-menu-badge` out of view. Both slots now clear the minimum width of a direct `div` child, so `truncate` works on a nested line with no extra classes. Markup that already sets `min-w-0` by hand is unaffected.

## v2.11.0

A release that adds `harmonia-extend.css`, letting a project compile the Tailwind utility classes Harmonia does not ship without duplicating what it already provides. It also gives the Bubble three more color variants including one painted from your own CSS variables, adds an elevated Sidebar style, ships the `border-x` and `border-y` utility classes, and fixes the last step of a Step Indicator stretching. There are no breaking changes.

### Extend Utility Classes

- **New: `dist/harmonia-extend.css`**, a Tailwind CSS v4 entry a project imports into its own stylesheet to generate exactly the utility classes Harmonia is missing - listed explicitly or found by scanning the project - with nothing Harmonia already ships generated a second time. See [Extend Utility Classes](docs/extend-utility-classes.md) for usage.

### Bubble

- **New `positive` and `information` variants**, so `data-variant` now covers the same semantic colors as the rest of the library alongside the existing `primary`, `secondary`, `warning`, `negative`, `outline` and `transparent`.
- **New `custom` variant**, painted from the `--bg-bubble` and `--fg-bubble` CSS variables instead of a semantic token, for a bubble colored per conversation or per participant. Set them on the bubble itself, on an ancestor, or in your theme CSS file.

### Sidebar

- **New `data-elevated` attribute** styles the sidebar with a border on its left and right plus a shadow. Like `data-floating` it is reactive, so toggling the attribute at runtime updates the sidebar. When both are set, `data-floating` wins.

### New utility classes

- **`border-x` and `border-y`** are now shipped and documented, adding a border on the left and right or the top and bottom.

### Step Indicator

- **Fixed: the last step stretched to fill the remaining space.** A step grew unless it was the last child of the indicator, so the collapsed-mode `x-h-step-indicator-counter` and `x-h-step-indicator-progress`, which sit after the last step, made that step grow too. A step now grows only when another step follows it.

### Coding agents

- **New Migration reference in the agent-readable skill** that ships in the package and in the Claude Code plugin. It lists the breaking changes only, grouped by version, so an agent upgrading a project between Harmonia versions gets the changes it has to act on without reading through every feature and fix.

## v2.10.0

A release that fixes a crash when a Harmonia page runs inside an iframe belonging to another origin and corrects the Week Picker's month navigation. The one breaking change is the frame `getBreakpointListener` measures. See "Breakpoint listener" below to migrate.

### Breakpoint listener

- **Breaking: `getBreakpointListener` now measures the current frame by default.** Its third argument is renamed from `frame` to `topFrame` and its meaning is inverted: leaving it out measures the frame the listener runs in, and passing `true` measures the topmost frame. To migrate, pass `true` as the third argument wherever you relied on the old default. The new default matches the CSS breakpoint variants a handler is usually paired with, which resolve against the current frame, so the two no longer disagree inside an iframe.
- **Fixed: a page inside an iframe from another origin crashed on load.** The listener read `matchMedia` off the topmost frame, which is a restricted proxy when the embedding page belongs to another origin, so the read threw `Permission denied to access property "matchMedia" on cross-origin object`. Because Alpine does not trap the error, it aborted the rest of the initialization and left every component after it dead. The topmost frame is now only read when asked for, and falls back to the current frame when it is unreachable.

### Week Picker

- **Fixed: `PageUp` and `PageDown` did not reliably move a whole month.** The focused week's Monday was stepped by a month and then snapped back to the start of its ISO week, which could land inside the month already on screen, leaving the header unchanged and moving focus to a different row. `PageDown` was affected on roughly 37% of dates and `PageUp` on 22%, where it could skip a month outright. Both now move the visible month by exactly one and keep focus on the same row.

## v2.9.0

A release that adds the new **Backdrop**, **Bottom Navigation**, **Floating Action Button** and **One-Time Password Input** components, rebuilds the **Tree** around a proper row, reworks the Sidebar's group and menu actions, and fixes how every component treats `aria-disabled`. The five breaking changes are the Tree rewrite, the Sidebar group actions, the `aria-disabled` keyboard behaviour, the removal of `data-disabled` from the Menu and the Select, and the removal of `data-label` in favor of `aria-label`, all covered below.

### New component: Bottom Navigation

- **Bottom Navigation** (`x-h-bottom-nav`) - a bar of top-level destinations along the bottom of the screen, for the primary navigation of an application on a phone.
- **New `--bottom-nav-height` theme variable and `h-bottom-nav` utility class**, so the layout around the bar can clear it without hard coding the value.

### New component: Floating Action Button

- **Floating Action Button** (`x-h-fab`) - a prominent, elevated button for the single most important action of a screen.

### New component: Backdrop

- **Backdrop** (`x-h-backdrop`) - a full-screen scrim that dims the page and animates its content in and out, for use behind command palettes, custom modals, or any panel that should sit above the rest of the interface.

### New component: One-Time Password Input

- **One-Time Password Input** (`x-h-otp`) - turns a native input into one or more groups of single-character cells for entering a verification code or PIN.

### Accessibility: `aria-disabled` no longer hides an item from the keyboard

- **Breaking: an `aria-disabled` item now stays in the arrow order.** Listbox options, select options, menu items, submenu triggers, menubar triggers, tabs and tree items marked `aria-disabled="true"` are reached by the arrow keys, `Home`, `End` and typeahead, can hold the roving tab stop, and are announced as unavailable. They still cannot be selected, activated, expanded or collapsed. Previously they were skipped, which hid them from screen reader users. Use the native `disabled` attribute, which is unchanged, when an item should be hidden rather than announced.
- Descendants of a disabled tree item are reachable too, and none of them can be activated.
- **Breaking: `data-disabled` is gone from the Menu and the Select.** `x-h-menu-item`, `x-h-menu-sub` and `x-h-select-option` now read `aria-disabled="true"` like every other component. To migrate, rename the attribute. `data-disabled` is unchanged on `x-h-input-group-addon` and `x-h-field`, where it is a styling hook only.
- **A disabled submenu trigger is now genuinely inert.** Neither hover, click, `ArrowRight` nor `Enter` opens it.
- **Fixed: `Enter` and `Space` could activate a disabled menu item.** Activating one is now a complete no-op, and it no longer closes the menu.
- **Fixed: an `aria-disabled` tab was fully clickable.** Tabs are now dimmed and pointer-inert, and a click or `Enter` no longer reaches the author's own selection handler.

### Rating

- **Breaking: the Rating is locked with `aria-disabled="true"`.** The `disabled`, `data-disabled` and `data-readonly` attributes are gone, and the separate read-only state with them. To migrate, replace them with `aria-disabled="true"`, which requires the explicit value. This also fixes `data-readonly="false"` having made a rating read-only.
- **Breaking: a locked Rating stays a focusable slider.** It used to become `role="img"` with every value attribute stripped and no tab stop, so a keyboard user could not reach it. It now keeps `role="slider"`, its tab stop and its `aria-valuenow` / `aria-valuetext` in every state, and only refuses input.
- **Fixed: a locked Rating destroyed the accessible name.** The score was written into `aria-label` on every render, overwriting the author's own name, and with `aria-labelledby` the score was never announced at all. The score now stays in `aria-valuetext` and the name is never touched.
- **New: `data-value-label` makes the announced score translatable.** `{value}` and `{max}` are substituted, defaulting to `{value} of {max} stars`.

### Translatable generated text

Strings that embed a number in English prose used to be hardcoded. Each is now a template with `{token}` placeholders substituted, so a translation can reorder the numbers rather than only replace words around them.

- **Carousel** - `data-item-label` names each slide. `{index}` and `{count}` are substituted, defaulting to `{index} of {count}`.
- **Bubble** - `data-valuetext-label` sets the position announced on the audio seek slider. `{current}` and `{duration}` are substituted, defaulting to `{current} of {duration}`.
- **Calendar** - `data-more-label` sets the month-view overflow button. `{count}` is substituted, defaulting to `+{count} more`.
- **Charts** - a new `seriesLabel` config key names a series that has no `name` of its own, defaulting to `Series {index}`. A new `tableLabels` key sets the column headers of the hidden data table, replacing the hardcoded `Category`, `Segment` and `Value`.

### Accessible names: `data-label` removed where `aria-label` already works

- **Breaking: `data-label` is gone from the Rating, the Carousel, the carousel indicators, the reactions group and the dual Range.** Each sits on an element the author writes, so `aria-label` could always be set on it directly. To migrate, rename the attribute to `aria-label`. Every default name is unchanged.
- **`data-label` stays where the element is generated**, for the single Range's handle and the dual Range's `data-min-label` / `data-max-label`. On a dual Range `data-label` no longer names the group, so move that one to `aria-label`.
- **Breaking: the audio seek slider is named with `data-seek-label`**, matching its `data-play-label` / `data-pause-label` siblings. Rename it from `data-label`.
- **Fixed: the Carousel ignored `aria-labelledby`**, overwriting it with the default name. It now honors either attribute.

### Tree

- **Breaking: the tree has been rebuilt around a row element and `x-h-tree-button` is gone.** An item is now a `li` holding a `x-h-tree-row`, with the label in a `x-h-tree-label`. To migrate, replace the `button x-h-tree-button` with a `div x-h-tree-row`, wrap the label text in a `span x-h-tree-label`, and move the checkbox inside the row. Icons stay plain `svg` children and the subtree stays where it was, a sibling of the row inside the same `li`.

```html
<!-- Before -->
<li x-h-tree-item.expanded="true">
  <span x-h-checkbox.tree><input type="checkbox" /></span>
  <button x-h-tree-button data-indicator="warning">
    <svg x-h-lucide data-lucide="folder"></svg>
    <span>src</span>
  </button>
</li>

<!-- After -->
<li x-h-tree-item="true">
  <div x-h-tree-row>
    <span x-h-checkbox.tree><input type="checkbox" /></span>
    <svg x-h-lucide data-lucide="folder"></svg>
    <span x-h-tree-label>src</span>
    <span x-h-tree-indicator data-indicator="warning" data-dot></span>
  </div>
</li>
```

- **Breaking: the `expanded` modifier is gone.** Items now detect their own children, so one added or removed by `x-if` or `x-for` updates the chevron and `aria-expanded` on its own. The expression carries only the expanded state.
- **Rows align across the whole tree**, with chevrons, checkboxes, icons and labels lining up on branch and leaf rows alike.
- **Nested items are indented**, and `data-line="true"` on a nested `x-h-tree.sub` adds a connecting line down its left side.
- **New: `x-h-tree-actions`** holds one or more buttons at the end of a row, with an `autohide` modifier. **`x-h-tree-action`** is the icon button to put inside it.
- **New: `x-h-tree-indicator`** marks a row's status at its right edge, as a color dot or a short badge.
- **New: a `tree-item-click` event**, dispatched on an item by click, `Enter` or `Space` and bubbling to the tree. With `expand()`, `collapse()` and `toggle()` on the item state, it is how selection is driven. The tree keeps no selection model of its own.
- **New keyboard behaviour.** Typing letters moves focus to the next matching item. `Space` toggles the focused row's checkbox when it has one and otherwise activates the item, while `Enter` always activates.
- **Checkboxes are a size smaller inside a tree**, matching the density of a row.

### Sidebar

- **Breaking: group action buttons must now be wrapped in `x-h-sidebar-group-actions`.** To migrate, move each existing `x-h-sidebar-group-action` inside a `x-h-sidebar-group-actions` wrapper in the group label. A group label can now carry more than one action.
- **`autohide` is now touch-aware.** Both `x-h-sidebar-group-actions` and `x-h-sidebar-menu-action` reveal their actions only for fine pointers, so they stay visible on touch devices instead of being permanently hidden. The menu action was also recentered vertically and now tracks the menu button height.
- **`data-size` is ignored while collapsed**, so a large logo button collapses to the same compact icon as the rest.
- **New `--sidebar-ring` theme variable** sets the focus outline color used within the sidebar (light and dark), joining the other `--sidebar-*` tokens in the theme generator.

### Menu

- **Disabling an item requires the explicit `"true"` value.** `x-h-menu-item` and `x-h-menu-sub` previously treated the attribute as set whenever it was present, so a `"false"` value still disabled the item. The attribute itself is now `aria-disabled`, covered above.

### List

- **List headers and items now round correctly at the top and bottom**, matching the container's corners in more layouts.
- **Breaking: the listbox is now a single tab stop.** `Tab` moves into the listbox and then past it, and the arrow keys move between the options inside, instead of every option being its own tab stop. Focus starts on the selected option, or on the first one when nothing is selected.
- **New: options can be disabled with `aria-disabled="true"`.** A disabled option cannot be selected, but the arrow keys, `Home`, `End` and typeahead still reach it.
- **New: typeahead.** Typing a character moves focus to the next option whose label starts with it.
- **`Home` and `End` no longer scroll the page** while they move focus, and `PageUp` and `PageDown` now act as aliases for them instead of doing nothing.
- **Arrow keys cross group boundaries reliably**, and focus can no longer land on a group header.

## v2.8.0

A release that expands the utility classes with single-side edge fades and grid column-line placement. The one breaking change is the mask utilities rename covered below.

### Mask utilities: renamed and expanded

- **Breaking: `h-mask` and `v-mask` were renamed to `fade-x` and `fade-y`.** The old class names no longer ship. `fade-x` fades the left and right edges, `fade-y` the top and bottom, following the same `-x` / `-y` axis convention as the rest of the library. Replace any `h-mask` with `fade-x` and any `v-mask` with `fade-y`.
- **New single-edge fades.** `fade-t`, `fade-b`, `fade-l`, and `fade-r` each fade a single edge (top, bottom, left, right), for hinting at more content in one direction while keeping the opposite edge sharp.

### New grid utilities: column start and end

- **`col-start-1-12` and `col-end-1-12`** position a grid item by the column line it starts and ends at (a four-column grid has lines 1 to 5), complementing the existing `col-span-*`. Both accept the `sm`, `md`, `lg`, and `xl` breakpoint prefixes.

## v2.7.2

Bugfix release

### Fixed Split panel percentage min/max not tracking the container on resize

A Split panel whose `data-min` or `data-max` was given as a percentage resolved that percentage to a fixed pixel size only once, at the width the page happened to have when the panel first rendered. Shrinking the window afterwards left the panel pinned at that stale floor, so it stopped shrinking with the container and overflowed horizontally (reloading at the narrow width appeared to fix it). Percentage `min` and `max` are now re-resolved against the current container size on every layout pass, so a panel keeps shrinking and growing with the space it is given.

## v2.7.1

Bugfix release

### Fixed SVG and Avatar styling in the sidebar menu button

When there was an SVG or Avatar inside a sidebar menu button and the sidebar was in collapsed mode, both elements scaled to fit the button size, which obscured the active button indicator. Added a size limit to those elements fixed the issue.

## v2.7.0

A release that adds a new **Responsive** utility directive for container-query-style class toggling, opens up the date formatting engine through a `$dateFormat` magic and a public `createDateFormatter` function, and configures every date and time component to honor the page's `<html lang>`. It also brings a collapsed mode to the Step Indicator, richer options and search to the Select, keyboard support to the Tooltip, and a documented set of z-index utility classes. The breaking changes are all in the Slot Picker: its day grid no longer collapses to one column on its own, and a slot is now selectable only when you bind an `x-model`. See "Slot Picker" below to migrate.

### New utility: Responsive

- **Responsive** (`x-h-responsive`) - a behavior-only directive that adds or removes classes based on the element's **own** width rather than the viewport, so a component can adapt to the space it is actually given (a sidebar, a resized panel, a grid cell) without every combination needing a viewport-prefixed class in the bundle. Pass an array of `{ op, width, classes?, callback? }` conditions where `op` is one of `>=`, `>`, `<`, `<=`, `==` and `width` is a number of pixels. Conditions are independent predicates, so more than one can match at once, and the directive only ever touches the classes you list.
- **A `callback` alternative to classes.** Each condition may carry a `callback` function instead of (or alongside) `classes`. It is called with a single boolean, `true` when the condition currently matches and `false` when it does not, once on mount with the initial state and then once each time that state flips, so it does not fire on every resize while the width stays on one side of the breakpoint. `classes` and `callback` are each optional, but every condition must have at least one of them.
- **`.parent` modifier** measures the element's parent instead of itself, for when a toggled class collapses the element's own box (for example `hidden`, which would otherwise report a width of 0 and never recover).

### Date Format

- **New `$dateFormat` magic.** `$dateFormat(value, config?)` returns a formatted date string inline in Alpine expressions (for example inside `x-text` or `:title`), or a formatted range when `value` is a `{ start, end }` object, with empty or invalid input returning `''`. `$dateFormat.with(config?)` returns a reusable formatter object exposing `format`, `parse`, `formatRange`, and `parseRange` for cases that also need to parse a string back into a `Date`. The config accepts the same `locale`, `order`, `delimiter`, `options`, and `rangeSeparator` keys as the directive's `data-*` attributes.
- **`createDateFormatter` is now public.** The formatting engine is exported from the package (`import { createDateFormatter } from '@codbex/harmonia'`) and exposed on the browser global (`Harmonia.createDateFormatter`), so it can be used outside Alpine, in application code or a build step. It returns the same reusable formatter as `$dateFormat.with`.
- **Locale now follows `<html lang>`.** When no locale is set explicitly, the `x-h-date-format` directive and the `$dateFormat` magic now inherit the locale from the page's `<html lang>` attribute, then the browser locale, so declaring the page language once formats every date accordingly. The plain `createDateFormatter` function deliberately does not read `<html lang>` and defers directly to the JavaScript engine's default locale when no `locale` is given.

### Component enhancements

- **Slot Picker** - see the breaking changes below, plus a new `x-h-slot-picker.responsive` modifier that opts back into collapsing the day columns into a single stacked column below the `md` breakpoint, and a new `x-h-slot-picker-title.text-only` modifier that drops the built-in title styling (the text, `data-slot`, and `aria-live` region stay) so you can style the heading yourself.
- **Select** - options gain a `data-description` attribute that renders a secondary muted line below the label (linked with `aria-describedby`), and an `<svg>` or `<img>` placed inside an option now renders as a leading icon before the label. The search control gains `data-include-desc="true"`, which extends matching to option descriptions for the `contains` and `contains-each` filters.
- **Step Indicator** - a new collapsed mode, toggled with `data-collapsed="true"` on `x-h-step-indicator`, shows only the active step in a compact column and works in both orientations. Two new directives are visible only while collapsed: `x-h-step-indicator-counter` renders a "Step X of Y" label (localizable with `data-step-label` and `data-of-label`, totals counted automatically from the registered items) and `x-h-step-indicator-progress` renders a thin `role="progressbar"` bar filling to the current step.
- **Toolbar** - a new `data-variant="clear"` paints the toolbar with the page background color instead of the header background, for a sticky toolbar layered over scrolling content.
- **Tooltip** - the tooltip now shows on keyboard focus, not just pointer hover, and can be dismissed with `Escape` while keeping the trigger focused. Its element now carries `role="tooltip"` and the decorative arrow is `aria-hidden`.

### Slot Picker

- **Breaking: the day grid no longer collapses on its own.** The Slot Picker previously stacked its columns into one below the `md` breakpoint and expanded to the configured day count at `md` and above. It now always shows the configured number of columns (they simply shrink on narrow containers). To restore the old auto-stacking behavior, add the new `x-h-slot-picker.responsive` modifier.
- **Breaking: a slot is selectable only with an `x-model`.** Selection is now opt-in: bind an `x-model` and slots become selectable (with `aria-pressed` and a selected state) as before. Without a model, slots are plain action buttons - they still fire the `slot-click` event but never enter a selected state, and `event.detail.slot.selected` is always `false`.

### Locale

- **Date and time components now honor `<html lang>`.** When no `locale` is configured, the Calendar, Inline Calendar, Date Picker, Month Picker, Week Picker, Time Picker, and Slot Picker now resolve their locale from the page's `<html lang>` attribute before falling back to the browser locale. A page marked `<html lang="de-DE">` on an English browser now renders German month and day names by default. Setting `locale` explicitly is unchanged.

### New utility classes

- New `z-1`, `z-10`, `z-50`, and `z-60` z-index utility classes are now shipped and documented on a new Z-Index utility classes page: `z-10` raises an element above normal flow, `z-50` matches the overlay layer used by popovers, dropdowns, and dialogs, and `z-60` sits above overlays for topmost elements such as notifications. As with any z-index, they only affect positioned elements.

### Dependencies

- Bumped `@floating-ui/dom` to `^1.8.0`.

### Documentation

- New Responsive utility page and a new Z-Index utility classes page, both added to the navigation.
- The Date Format page documents the `$dateFormat` magic, the public `createDateFormatter` function, and the `<html lang>` locale fallback, with runnable examples for inline formatting, parsing through the factory, and plain-JS use.
- The agent-readable skill that ships in the package was regenerated to match the updated docs.

## v2.6.0

A release that rewrites the **Range** slider from scratch to drop the third-party `nouislider` dependency, so the slider is now a native-input-backed, Tailwind-styled control with a smaller footprint. It also brings invalid-state styling to more components, two newly exposed focus utility classes, and a bundle-size optimization that shrinks the JavaScript output. The only breaking change is the Range rewrite. See "Range" below to migrate.

### Range

- **Breaking: the Range slider was rewritten and no longer uses `nouislider`.** It is now a native-input-backed slider styled with Tailwind, which also removes `nouislider` from the package's dependencies.
- **Breaking: markup now requires a child `<input>`.** The element must contain a native `<input>` as a direct child, from which the slider takes its value, `name`, and disabled state (the directive throws when the input is missing). The `disabled` attribute now goes on that inner input rather than on the wrapper element.
- **Breaking: configuration moved from a config object to modifiers and `data-*` attributes.** The old `x-h-range="config"` object and the `auto-hide-tips` attribute are gone. Orientation and dual handles are now `x-h-range.vertical` and `x-h-range.dual` modifiers (combinable), and the range is configured with `data-min`, `data-max`, `data-step`, `data-value`, `data-tooltips` (`true` for always visible or `auto` for on-interaction), `data-unit`, `data-label`, and `data-min-label` / `data-max-label` for the dual handles.
- **Breaking: the `x-model` shape changed.** A single slider now models a plain number instead of an array, while a `.dual` slider models a `[low, high]` array. The model updates live during dragging.
- **New styling hooks.** The slider exposes `data-slot` values (`range`, `range-input`, `range-fill`, `range-handle`, `range-tooltip`) that replace the old `.harmonia-slider` and `noUi-*` selectors, so any custom CSS keyed on those old classes must be retargeted.
- Each handle is a `role="slider"` with the full `aria-value*` set and an accessible label, is fully keyboard operable (arrow keys step, PageUp / PageDown jump by ten steps, Home and End go to the bounds, all RTL-aware), and dual handles cannot cross. The slider dispatches `input` during dragging and `change` on release, integrates with native forms (submitted value, form reset, and constraint validation), and shows its invalid state on submit or immediately when an ancestor opts in with `data-validate="immediate"`.

### Invalid state improvements

- **Checkbox and Radio** - an invalid checkbox or radio (native `:invalid` / `:user-invalid` state or `aria-invalid="true"`) now renders with a negative-colored fill or indicator, matching the error styling of the other inputs.
- **Tile** - a tile group whose input is invalid now shows a negative border, so an invalid radio or checkbox group built from tiles is visually flagged.
- **Calendar** - the calendar's slider handles now mirror the invalid state of their underlying input through `aria-invalid`, so the error is announced on the focusable handle that assistive technology actually reaches.

### New utility classes

- New `focus-ring` and `focus-outline` utility classes, the same focus indicators Harmonia components use internally, are now exposed so custom focusable elements can match the built-in focus styling. `focus-ring` colors the border and draws a translucent ring, `focus-outline` draws a focus outline (pair it with an outline color such as `outline-ring/50`), and both apply only on `:focus-visible`. Documented on a new Focus Indicator utilities page.

### Bundle size

- Long, repeated Tailwind class strings (the disabled, invalid, and picker-wrapper variants) that were duplicated inline across many components are now consolidated into shared constants that the components import. Identical class strings already collapse to a single CSS rule, so this leaves the rendered output unchanged and purely shrinks the JavaScript bundle. Dropping `nouislider` and its stylesheet reduces the footprint further.

### Documentation

- New Invalid state examples for the Checkbox, Radio, Select, File Upload, Input Group, and Tile, and new Disabled examples for the Button, Tabs, and Step Indicator.
- A new Focus Indicator page under the utility classes documents `focus-ring` and `focus-outline`.
- The agent-readable skill that ships in the package was regenerated to match the updated docs.

## v2.5.0

A release that adds two new components - a chat-style **Bubble** and a **Carousel** - and reworks the **Slot Picker** so you compose its toolbar yourself from small control directives. The Slot Picker also gains colored slots, selectable sub-slot tiles, a configurable day count, and an optional now indicator, and the Calendar gains a rejected event status. The breaking changes are all in the Slot Picker: it no longer renders a toolbar of its own, its host-level label attributes were removed, and the slot `icons` shape changed. See "Slot Picker" below to migrate.

### New component: Bubble

- **Bubble** (`x-h-bubble`) - a chat message surface with left or right alignment (`data-align`) and six semantic color variants (`data-variant`: primary, secondary, warning, negative, outline, transparent), both reactive at runtime. You compose a message from optional parts placed inside it: `x-h-bubble-header`, `x-h-bubble-content`, `x-h-bubble-footer`, an image (`x-h-bubble-image`, which requires `alt`), a two-column `x-h-bubble-gallery` with a `x-h-bubble-gallery-more` "+N" overlay, a file attachment (`x-h-bubble-file`), a link preview (`x-h-bubble-link`), and a `x-h-bubble-reactions` pill that overlaps the bubble edge and flips side with the alignment.
- **Audio attachments** - `x-h-bubble-audio` turns any `<audio>` into a custom, accessible player with a play/pause button and a `role="slider"` seek track that shows the current and total time. The slider is keyboard operable (Left/Right and Up/Down seek by five seconds, Home and End jump to the start and end) and supports pointer dragging, and its labels are localizable (`data-play-label`, `data-pause-label`, `data-label`).

### New component: Carousel

- **Carousel** (`x-h-carousel`) - a horizontal slideshow that shows one slide at a time with wraparound looping. Compose it from `x-h-carousel-content` (the track), one `x-h-carousel-item` per slide, `x-h-carousel-control` buttons with a `.previous` or `.next` modifier, and an `x-h-carousel-indicators` container that generates one dot per slide. Configure it with `data-autoplay`, `data-interval` (default 5000ms), `data-loop`, `data-start`, and `data-label`.
- Full keyboard support (Left/Right move between slides, Home/End jump to the first and last), a `region` role with `aria-roledescription="carousel"`, per-slide `group` roles, and controls that disable themselves at the ends when looping is off. Autoplay pauses automatically on hover and focus, slide transitions honor the reduced-motion preference, and a `change` event fires on the host with the new slide index in `event.detail.value`.

### Slot Picker

- **Breaking: you now compose the toolbar.** The Slot Picker renders only the day grid - it no longer builds its own toolbar. Build one from an `x-h-toolbar` wrapping the new control directives, each on an ordinary `x-h-button` that supplies the icon, label, and styling while the directive supplies the behavior: `x-h-slot-picker-previous` and `x-h-slot-picker-next` (page the window and disable at the `minDate` / `maxDate` bounds), `x-h-slot-picker-today` (return to the current day), `x-h-slot-picker-title` (the current period heading, an `aria-live` region), and `x-h-slot-picker-calendar` (opens a calendar popover to jump to any date). Each control must be a descendant of `x-h-slot-picker`.
- **Breaking: host label attributes removed.** Because you now own the buttons, `data-aria-prev`, `data-aria-next`, `data-aria-calendar`, and `data-today-label` were removed - put an `aria-label` or visible text on your own buttons instead. `data-unavailable-label` is the only host label attribute that remains. The calendar popover is now built lazily, only when a `x-h-slot-picker-calendar` control is present, and takes its accessible name from that control through `aria-labelledby` (generating an id when the button has none, reusing a consumer-supplied one).
- **Breaking: the slot `icons` shape changed.** Corner badges are now `icons: { left, right }`, each an optional array of `{ url, alt }` shown in the top-left and top-right corners. The old `icon: { url, alt }` and flat `icons: [...]` (top-right only) are gone.
- **Configurable window** - a `days` config key (default 3, up to 7) sets how many days are visible, and the previous and next controls page by that amount.
- **Now indicator** - a `showNowIndicator` config key draws a red current-time line in today's column that repositions itself and survives midnight.
- **Colored slots** - slots accept `color`, `status` (`confirmed`, `unconfirmed`, or `rejected`), `description`, and `note`. A colored slot keeps its color when unavailable and shows a color-matched ring when selected, a rejected slot renders with a dashed outline, and the palette matches the Calendar.
- **Sub-slot tiles** - a slot can carry a `tiles` array of individually selectable cells grouped under the slot's time label.
- **Richer `slot-click`** - `event.detail.slot` now also carries `description`, `note`, `color`, `status`, `key`, and `tileIndex`.

### Component enhancements

- **Calendar** - events accept a new `rejected` status, rendered as an outlined pill with a dashed border and announced as "rejected" to assistive technology, alongside the existing `confirmed` and `unconfirmed` statuses.

### New icons

- `file`, `link`, `play`, and `pause`, with the matching `File`, `Link`, `Play`, and `Pause` ESM constants.

### Documentation

- New **Coding Agents** page documenting the agent-readable skill that ships inside the package and the Claude Code plugin, so coding agents reach for the right `x-h-*` directives.
- Bubble and Carousel were added to the components list and navigation, and the docs site gained social preview cards (OpenGraph and Twitter metadata).

## v2.4.0

A release that adds two new date pickers - Month Picker and Week Picker - and makes the number input and the date and time pickers behave well inside table cells. It also fixes step indicators whose steps are generated dynamically. The only breaking change is the removal of the custom `position-fit` utility, which is replaced by the standard `inset-0` class.

### New components: Month Picker and Week Picker

- **Month Picker** (`x-h-month-picker`) - a text input paired with a popup that has a year header and a 12-month grid for selecting a month and year. The model is a `YYYY-MM` string. Supports `x-model`, the `table` modifier, a `locale` configuration key, and the trigger/popup, data-slot, and ARIA wiring shared with the date picker.
- **Week Picker** (`x-h-week-picker`) - a text input paired with a Monday-first month calendar whose rows are whole ISO weeks, for selecting a single week. The model is a `YYYY-Www` ISO week string, with the same `x-model`, `table` modifier, `locale`, and accessibility support.

### Table-cell input improvements

- **Number Input** (`x-h-input-number.table`) - inside a table the step buttons now stack into a single narrow column (plus over minus) instead of sitting side by side, so they no longer overflow or cover the value in a narrow cell. The input shrinks and the value truncates gracefully.
- **Date, Datetime, Month, and Week Pickers** (`.table`) - the trigger button may now shrink below its square shape, down to a still-tappable minimum, when the cell is cramped, keeping the value readable instead of forcing overflow.
- **Inner dividers** - the divider between the input and its trigger or step buttons now follows the table's border style: it is shown only when the table draws horizontal row lines (`data-borders="rows"` or `"both"`) and hidden when the table has no borders or only column borders.

### Step Indicator fix

- Items whose step number is an expression - for example generated with `x-for` from a loop index - now resolve to the correct step. Previously the item's step was read in a way that broke dynamically generated steps.

### Utility classes

- **Breaking: the custom `position-fit` class has been removed in favor of the standard `inset-0` utility.** It produces the same `top: 0; right: 0; bottom: 0; left: 0;`. Replace any `position-fit` with `inset-0`.

### Documentation

- The date and time related components (Calendar, the pickers, Inline Calendar) are now grouped together in the components list and landing page, so the related pickers are easy to find instead of being scattered across the alphabetical list.

### Consistent focus rings

- Focus rings across components (dialog, select, tree, calendar, time and slot pickers, table cells, and the pickers) now use a spacing-relative ring width, so the focus outline is consistent everywhere.

## v2.3.1

Bugfix release

### Fixed Avatar fallback

The avatar fallback directive has it'w own background, which interfered with the avatar color set using the `data-color` attribute. The fallback background is now transparent.

### Fixed input dropdown in form fields

The `x-h-field` directive added a `transform-gpu` class to every field wrapper, which sets `transform: translateZ(0)` - and any non-none transform creates a new stacking context (plus a containing block for the absolutely-positioned dropdown).

Any input dropdown is a descendant of that field, so its `z-50` class only competed inside the field's own stacking context, and it could never escape it. Every sibling `x-h-field` below was also a stacking context (all effectively at level 0), and sibling stacking contexts at the same level paint in DOM order. Later fields therefore painted on top of the open dropdown.

The fix was to remove the `transform-gpu` class.

## v2.3.0

A release that adds read-only support to the text-like inputs, makes the disabled opacity themeable through a new `--opacity-disabled` variable, ensures every input reacts to `disabled` and `readonly` being toggled at runtime, and fills the documentation with Disabled and Read-only examples for all inputs. No breaking changes.

### Read-only support for text-like inputs

- **Input, Textarea, Number Input, Date Picker, Datetime Picker, Time Picker** - the native `readonly` attribute on the (inner) input is now styled: the value is shown with a muted background, normal text color, and a default cursor, clearly distinct from the dimmed disabled look. Read-only is fully dynamic, so toggling the attribute at runtime updates the styling.
- **Date, Datetime, and Time Picker** - a read-only picker is locked: the trigger no longer opens the popover with mouse or keyboard, and it exposes `aria-disabled` (kept in sync when the attribute is toggled at runtime), so the value cannot be changed while it stays selectable and readable.
- **Number Input** - a read-only number input hides its step buttons entirely, and the steppers no longer change the value.

### Themeable disabled opacity

- New `--opacity-disabled` variable in the light and dark themes (default `0.5`), exposed as an `opacity-disabled` utility class. All components now dim disabled elements with it instead of the hardcoded `opacity-50`, so themes can tune how muted disabled controls look. Documented under Custom Themes and the opacity utilities, and available in the theme generator.

### Disabled state improvements

- **Checkbox, Radio, Switch** - a label following a disabled control is now dimmed and shows the not-allowed cursor, matching how the text input dims its content.
- **File Upload** - now reacts to the `disabled` attribute being set or removed after the initial render. Previously the dimmed, non-interactive state was applied only when the input was disabled at initialization.
- **Rating** - the `disabled`, `data-disabled`, and `data-readonly` attributes are now fully reactive: toggling them at runtime switches the role between `slider` and `img`, updates `tabindex`, the ARIA value attributes, and the dimming, and restores interactivity when they are removed.
- **Date and Datetime Picker** - the trigger is now also locked when the input is disabled. Previously it could still be opened with the keyboard, since only pointer events were blocked.

### Documentation

- Every input page gains a Disabled example (Input, Textarea, Number Input, Input Group, Checkbox, Radio, Switch, Select, File Upload, Range, Date Picker, Datetime Picker, Time Picker), and the text-like inputs gain a Read-only example showing the muted read-only look.

## v2.2.0

A release that adds a menubar component, rebuilds the charts as scalable vector graphics with two new chart types and an export utility, and brings smaller component, icon, and utility additions. No breaking changes to the documented API. Custom CSS that targeted the charts' old div-based internals may need updating, since charts now render as SVG.

### New component: Menubar

- **Menubar** (`x-h-menubar`) - a horizontal bar of always-visible command menus, like the "File Edit View" menus found in desktop applications. Each top-level item opens a dropdown powered by the existing Menu component, so submenus, labels, separators, and checkbox and radio items all work inside. While a menu is open, hovering or focusing a sibling trigger switches to that menu without an extra click, just like in desktop applications. The bar is a single Tab stop with full keyboard operation: `Left` / `Right` move across the top-level items (switching the open menu along the way), `Down` / `Enter` / `Space` and `Up` open the focused menu at its first or last item, and `Home` / `End` jump to the ends of the bar.

### Charts rebuilt as SVG

- All charts are now drawn as SVG vector graphics instead of styled divs, so they stay crisp at any size and zoom level and can be exported. The configuration objects, theming, tooltips (including click-to-pin), events, legends, and accessible data tables all work as before.
- **New chart types** - **Polar Area** (`x-h-chart-polar-area`) compares magnitudes with equal-angle slices that reach further from the center as their value grows, and **Radar** (`x-h-chart-radar`) compares several quantitative dimensions at once, drawing each series as a closed shape across the axes. Both come with docs, configuration references, and events.
- **Chart Export** - new `chartToSvg` and `chartToImage` functions (on the `Harmonia` global and as named ESM exports) capture a chart exactly as currently rendered, including the active light or dark theme colors. `chartToSvg` returns standalone SVG markup that looks identical at any size, and `chartToImage` resolves with a PNG (or JPEG/WebP) data URL with configurable background, pixel density, format, and quality. Documented under Utilities.
- **New `data-font-size` attribute** on every chart element (`xs` default, `sm`, `base`, `lg`) scales all chart text, such as labels, axis ticks, and the legend.

### Component enhancements

- **Sidebar** - new `data-logo` attribute on menu buttons. When the sidebar is collapsed, it removes the button padding and makes the leading icon or avatar fill the button. Use it on buttons that show a brand logo in the header or footer, or a user avatar elsewhere in the sidebar.
- **Lucide plugin** - `data-lucide` is now reactive on `<svg>` placeholders: changing it (for example via `:data-lucide`) re-renders the icon in place, just like the icon component's `data-icon`. A re-render removes only the classes the previous icon introduced, while author-set classes are kept.

### New icons

- `eye`, `eye-off`, and `inbox`, with the matching `Eye`, `EyeOff`, and `Inbox` ESM constants.

### New utility classes

- SVG paint utilities matching the standard palette: `fill-*` and `stroke-*` for `white`, `black`, and the ten palette colors at the 500 step.

### Fixes

- **Include** - inline scripts in a fragment loaded with `data-js` now execute synchronously when the fragment is inserted. Previously Alpine initialized the inserted markup between scripts, so registrations from any script after the first were not picked up.

## v2.1.2

A patch release that makes the icon component's `data-link` attribute reactive and keeps leading icons visible in collapsed sidebars. No breaking changes.

### Component enhancements

- **Icon** - the `data-link` attribute is now reactive: bind it with `:data-link` and the SVG is fetched again and replaced whenever the value changes, just like `data-icon`. Classes on the fetched SVG's root element are merged with the classes already on the icon instead of replacing them, and a re-render removes only the classes the previous SVG introduced while author-set classes are kept. Out-of-order responses from rapid link changes are discarded, a failed fetch leaves the current icon intact, and removing `data-link` falls back to rendering `data-icon`.
- **Sidebar** - a leading SVG icon in a menu button now stays visible when the sidebar is collapsed, filling the button the same way a leading avatar does. This makes product logos loaded with the icon component usable in product switch headers.

## v2.1.1

A patch release that synchronizes the i18next plugin's language across tabs and iframes, adds bubbling `change` events to the time and datetime pickers, and brings small docs improvements. No breaking changes.

### i18next: language synchronization across tabs and iframes

- Languages switched through `$i18n.changeLanguage` are now persisted to localStorage (under `codbex.harmonia.language` by default) and propagate to every other same-origin document that uses the plugin, embedded iframes and other browser tabs alike, exactly like the color mode does. Calling `i18next.changeLanguage(...)` directly on the global still updates only the current document.
- A document that loads after a change (a late iframe, a new tab, a reload) adopts the stored language as soon as its own i18next instance initializes, overriding the configured `lng`. The docs show how to seed `i18next.init` from the stored key to avoid the brief flash of the default language.
- The `Harmonia` global gains a `plugins` container where opt-in plugin bundles expose their APIs: the i18next bundle registers `Harmonia.plugins.i18next` with `setLanguageStorageKey` / `getLanguageStorageKey` for configuring the storage key (also named exports of the ESM build). Only documents using the same key sync with each other.
- The plugin docs add a live "Cross frame synchronization" example that embeds a real second Harmonia page in an iframe, driving and following the language of the parent page.

### Component enhancements

- **Time Picker** - the `change` event fired after a popup selection now bubbles, so it can be handled on the `x-h-time-picker` element itself.
- **Datetime Picker** - fires a bubbling `change` event on its input whenever the combined date and time value changes.
- The date, time, and datetime picker docs gain an Events section and a "Listening for changes" example, so reacting to a selection needs no `$watch`.

### New utility classes

- `mx-auto`.

### Docs and tooling

- Typing `/` inside a live example input (a date, for instance) no longer opens the docs search box. The search hotkey handler saw the shadow host instead of the inner input, so editable origins are now detected through the composed event path.

## v2.1.0

A release that adds translations through an opt-in i18next plugin, ships two new full application templates (Granite ERP and Onyx Chat), extends the badge indicator and avatar and rebuilds the skill generator. No breaking changes.

### New plugin: i18next (opt-in)

- Optional binding glue for [i18next](https://www.i18next.com/): the `x-h-translate` directive renders translations into an element's text content, and the `$t` / `$i18n` magics translate and switch languages from expressions and `Alpine.data` objects. Everything re-renders reactively on language changes and resource loads, including when `i18next.changeLanguage()` is called directly on the global. Uses `window.i18next` (never bundled) and ships as a separate bundle (`dist/harmonia-i18next.js` / `.min.js`) that CDN users add as an extra `<script>`; ESM consumers get an `I18next` export. It is deliberately left out of the default bundle and default registration. Documented under "Plugins".
- `x-h-translate` takes the key from its expression (a string, or a `[key, options]` array for interpolation and plurals). The element's initial text content, or a `data-fallback` attribute, provides fallback text shown while the key cannot be resolved (not yet initialized, or missing from the loaded resources); it rides i18next's own `defaultValue` option, so an explicit `defaultValue` in the options still wins.
- `$i18n` exposes a reactive `language` (plus `languages`, `isInitialized`, `changeLanguage`, `exists`, and `dir`), so language-switcher UIs can highlight the active language.

### New templates

- **Granite ERP** (`docs/public/templates/granite-erp/`) - a multi-page ERP app split across one shell, two scripts, and thirteen page fragments (dashboard, inbox, approvals, invoices with a detail view, bills, customers, vendors, inventory, documents, reports, settings, not-found), routed client-side with Pinecone Router.
- **Onyx Chat** (`docs/public/templates/onyx-chat/`) - a team chat app with channels, direct messages, reactions, and simulated replies across one shell, two scripts, and six page fragments; it showcases collapsed-sidebar avatars, badge-indicator presence colors, and notifications.
- The template showcase on the docs home page now supports multi-file templates with per-file tabs and a description.

### Component enhancements

- **Badge indicator** - new `data-position` attribute (`top-right` default, `top-left`, `bottom-left`, `bottom-right`) anchors the indicator to any corner of the host, with tuned offsets on `rounded-full` hosts; new `data-size="sm"` renders a compact indicator for both labelled badges and dots. Position, size, variant, and dot all react to attribute changes.
- **Avatar** - new `primary` variant, and a new `data-color` attribute that fills the avatar solid with one of the twelve standard palette colors (overrides `data-variant`; `white` and `yellow` get a dark foreground for contrast; the secondary hover styling on button avatars is suppressed). Icons inside avatars are now colored through `currentColor`, replacing the per-variant svg fill classes.
- **Sidebar** - a leading avatar in header items and menu buttons now behaves like a leading icon and stays visible when the sidebar is collapsed; the docs add "Product switch header" and "Collapsed with avatars" patterns.
- **Lucide plugin** - `<svg x-h-lucide>` placeholders are now rendered in place, so Alpine directives on the icon (`x-show`, `:class`, `x-transition`, `@click`, ...) keep working; any other tag is still replaced by the rendered svg, and combining such a placeholder with another directive now throws a descriptive authoring error instead of silently breaking.

### New utility classes and tokens

- New `text-2xs` type scale step (`0.625rem`), including responsive variants.
- `self-{start,center,end,stretch}`, documented on a new "Align Self" page.
- `h-mask` / `v-mask` - fade out the horizontal/vertical edges of overflowing content, documented on a new "Masks" page (generalized from the breadcrumb-internal `h-mask-bc`).
- `tabular-nums`, `select-none`, `wrap-{break-word,anywhere}`, `rounded-control`, `shrink-0`.
- `bg-card`, `bg-background`, `border-border`, `hover:bg-muted`, `group-hover:opacity-100`, and `group-focus-within:opacity-100`.

### Docs and tooling

- **Live examples are single-source.** New `LiveExample` and `IconGallery` doc components run the exact fenced code they display, so the shown code and the running demo can never drift; `component-container` no longer fetches fragment files and rejects inline markup with a descriptive error. The per-example HTML fragment files under `docs/public/components/` are gone.
- **Agent docs generator** - strips the VitePress wrapper tags from transcribed docs, expands `<<< @/path` file snippets (so multi-file templates transcribe fully), converts `::: info` style containers to blockquotes, and links every reference back to the full docs; a test guards against wrapper tags leaking into `skills/`.
- `.claude-plugin` homepage now points to https://www.codbex.com/harmonia/.

## v2.0.0

A major release that grows the component set, adds first-class charting, ships an AI agent skill + Claude Code plugin, introduces an opt-in Lucide icon plugin, and refactors the date/time pickers, icons, and form validation. Includes breaking renames, so the version is bumped to 2.0.0.

### Breaking changes

- **Breaking: date/time pickers refactored to use standard model values** instead of custom formats, so `x-model` bindings behave predictably across the picker family.
- **Breaking: icon rendering changed from a modifier to the reactive `data-icon` attribute.** `x-h-icon.home` becomes `x-h-icon data-icon="home"`. The icon now switches dynamically when `data-icon` changes at runtime.
- **Breaking: utility class `absolute-fit` renamed to `position-fit`.**
- **Breaking: built-in icons renamed:** `info.svg` -> `circle-info.svg`, `warning.svg` -> `circle-warning.svg`.
- **Breaking: form validation now defers to `:user-invalid` instead of `:invalid`.** Inputs, input-groups, and fieldsets no longer show error styling on initial load; they show it only after interaction/submit. Opt back into immediate on-load validation with `data-validate="immediate"` on an ancestor.

### New components

- **Charts** - a new `x-h-chart-*` family: `line`, `bar`, `doughnut`, `pie`, and `scatter`. Driven by a single reactive config object, theme-aware, with docs and theming fragments for each type.
- **Datetime Picker** (`x-h-datetime-picker`) - combined date + time selection.
- **File Upload** (`x-h-file-upload`).
- **Rating** (`x-h-rating`) - star rating input (ships new `star`, `star-half`, `star-hollow` icons).
- **Slot Picker** (`x-h-slot-picker`) - time-slot selection.
- **Inline Calendar** - documented calendar usage rendered inline rather than in a popover.

### New plugin: Lucide (opt-in)

- Optional `x-h-lucide` directive that renders [Lucide](https://lucide.dev/) icons via the `window.lucide` global. Ships as a separate bundle (`dist/harmonia-lucide.js` / `.min.js`) that CDN users add as an extra `<script>`; ESM consumers get a `Lucide` export. It is deliberately left out of the default bundle and default registration. Documented under a new "Plugins" section.
- Fixed a re-initialization bug where the directive attribute was copied onto the rendered SVG, causing a spurious "no icon name found" error.

### AI agent tooling

- **Harmonia skill** (`skills/harmonia/`) - a generated agent-facing knowledge base (a `SKILL.md` router, one `references/<name>.md` per component, `llms.txt`, and a `utility-classes.md` allowlist) so coding agents can author correct Harmonia markup. Generated from the docs by `scripts/generate-agent-docs.cjs` on every build; the package now ships the `skills/` directory.
- **Claude Code plugin** (`.claude-plugin/`) - the skill doubles as an installable Claude Code plugin (`plugin.json` + `marketplace.json`).
- Added `AGENTS.md` / `CLAUDE.md` with architecture, conventions, and testing guidance.

### New template

- **Slate Dashboard** (`docs/public/templates/slate-dashboard.html`) - a full, working, theme-aware dashboard showcasing the breadth of the library (sidebar navigation switching views, toolbar, breadcrumb, cards, all chart types, a filterable/paginated customers table, a functional add-customer dialog with inline validation, functional notifications, and a working theme switcher). Linked from a new "Templates" section on the docs home page.

### Component enhancements

- **Popover** - the trigger now supports two-way open-state binding (`x-h-popover-trigger="open"`) that stays automatic (toggle on click, dismiss on outside click) while remaining settable from elsewhere; adding your own `@click` switches it to fully manual control. New `data-max-w` attribute caps the popover width at a container-size token, clamped so it can never overflow the viewport.
- **Progress** - new circular variant (`data-type="circle"`) with an indeterminate `data-loading` spinner and `data-variant` colors, plus a `progress-loading` keyframe animation.
- **Sidebar** - new `data-borderless` mode and reactive border handling; menu-badge support.
- **Icon** - respects an author-supplied `fill-*` class instead of always forcing `fill-current`.
- **Inputs / input-groups / fieldsets** - validation moved to `:user-invalid` with the `data-validate="immediate"` opt-in (see breaking changes); transition utilities consolidated to `transition-[color,box-shadow]`.
- **Calendar** - substantial refactor with locale-aware parsing (including Arabic and other locale date strings), configurable order and delimiter options, and shared calendar math extracted to `src/common/`.

### New utility classes and tokens

- Responsive `col-span-1..12` and `row-span-1..12`.
- `line-clamp-1..6`.
- `whitespace-pre-line`.
- `position-fit` (renamed from `absolute-fit`) and new `position-center` helper.
- `{top,left,right,bottom}-0`.
- Sizing scales extended to start at 1 (was 4): `size-*`, `h-*`, `w-*`, `min-h-*`, `max-h-*`, `min-w-*`, `max-w-*`.
- Sidebar color utilities: `bg-sidebar`, `text-sidebar-foreground`.
- Standard palette utilities for general use: `bg-white/black`, `text-white/black`, and `{bg,text}-{red,orange,yellow,green,blue,purple,pink,indigo,gray,teal}-500`.

### Build and infrastructure

- Icon data map is now generated from `icons/*.svg` at build time via `scripts/generate-icons.cjs` (`npm run icons:generate`); new `ellipsis` icon added.
- `npm run build` now also runs `agent-docs:generate` and builds the Lucide bundles.
- Tailwind no longer scans `tests/` (prevents test literals from leaking classes into the shipped CSS).
- New shared helpers under `src/common/` (`ancestor`, `chart`, `colors`, `intl`, `picker-popover`, `time`, `icon-data`) and `src/utils/` (`date-format`, `dismiss`), plus a `date-format` Alpine plugin.
- New test suites for charts, pickers, file-upload, rating, slot-picker, colors, time, date-format, dismiss, the ESM module surface, the generated agent docs, and doc structure.
