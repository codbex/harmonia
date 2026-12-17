// The directives that replace the content of their element, and with it an element a component added there.
const writers = ['text', 'html', 'h-translate', 'h-date-format'];

// Throws when `el` carries one of them. The text is bound on an element inside instead.
export function rejectContentDirectives(Alpine, el, original) {
  for (const name of writers.map((writer) => Alpine.prefixed(writer))) {
    const attribute = [...el.attributes].find((attr) => attr.name === name || attr.name.startsWith(`${name}.`));
    if (attribute) throw new Error(`${original} cannot be used on an element with ${attribute.name}, place ${attribute.name} on an element inside it`);
  }
}
