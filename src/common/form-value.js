/**
 * Makes a form send a picker's value in place of the text its input shows.
 *
 * A picker's input holds the text shown, such as `6/18/2026` or `01:33 PM`,
 * which depends on the locale and the display format. A form would send that
 * text, where a server needs the value the model holds, `2026-06-18` or `13:33`.
 * The input's own value is left as it is, so the user still reads the text.
 *
 * The browser fires `formdata` whenever it collects the fields of the form, on
 * a submit by the user, `requestSubmit()`, `submit()` and `new FormData(form)`.
 *
 * @param {HTMLInputElement} input - the picker's input, the field the form sends
 * @param {() => { shown: string, value: string }} read - the text the input shows
 *   for the picker's value, and the value the form gets for it
 * @returns {() => void} stops it, for the directive's cleanup
 */
export function sendFormValue(input, read) {
  const form = input.form;
  if (!form) return () => {};

  const onFormData = (event) => {
    // The browser leaves a disabled input out of the form data.
    // Without this check, the search below could match another field with the same name and text, and change that field's value.
    if (input.matches(':disabled')) return;
    const { shown, value } = read();
    // Text the user typed that the picker could not read is not the picker's value, so it is sent as typed.
    // A normal submit never gets this far, since the picker marks the input invalid.
    if (shown === value || input.value !== shown) return;
    const entries = [...event.formData];
    // None for an input without a name, which the browser leaves out too.
    const own = entries.find(([name, sent]) => name === input.name && sent === shown);
    if (!own) return;
    own[1] = value;
    // Written again in their order. `set` would move the field to the place of
    // the first one of its name and drop the others, such as the rows of a list.
    for (const [name] of entries) event.formData.delete(name);
    for (const [name, sent] of entries) event.formData.append(name, sent);
  };

  form.addEventListener('formdata', onFormData);
  return () => form.removeEventListener('formdata', onFormData);
}
