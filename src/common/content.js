// The directives that replace the content of their element, and with it an element a component added there.
const writers = ['text', 'html', 'h-translate', 'h-date-format', 'h-include'];

// Throws when `el` carries one of them. The text is bound on an element inside instead.
export function rejectContentDirectives(Alpine, el, original) {
  for (const { name } of el.attributes) {
    for (const writer of writers) {
      const directive = Alpine.prefixed(writer);
      if (name === directive || name.startsWith(`${directive}.`)) throw new Error(`${original} cannot be used on an element with ${name}, place ${name} on an element inside it`);
    }
  }
}
