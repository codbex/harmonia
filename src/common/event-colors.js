// Named colors for calendar events and slot-picker slots. Each color maps to a
// filled variant (solid background), an outlined variant (border only), and a
// ring class (matching the fill step at 50% opacity) for a selection ring.
//
// Every text must have a contrast of around 4.5:1 or above, against what is behind it in both light and dark mode.
// An outlined variant draws its border in its text color.
//
// This is intentionally separate from src/common/colors.js, which is the plain
// single-step palette (KNOWN_COLORS, `<utility>-<name>-500`) used by the chart
// and rating components.
export const EVENT_COLORS = {
  blue: { filled: ['bg-blue-600', 'text-white'], outlined: ['border', 'border-current', 'text-blue-700', 'dark:text-blue-400'], ring: 'ring-blue-600/50' },
  red: { filled: ['bg-red-600', 'text-white'], outlined: ['border', 'border-current', 'text-red-700', 'dark:text-red-400'], ring: 'ring-red-600/50' },
  green: { filled: ['bg-green-700', 'text-white'], outlined: ['border', 'border-current', 'text-green-700', 'dark:text-green-400'], ring: 'ring-green-700/50' },
  yellow: { filled: ['bg-yellow-300', 'text-yellow-950'], outlined: ['border', 'border-current', 'text-yellow-700', 'dark:text-yellow-400'], ring: 'ring-yellow-300/50' },
  purple: { filled: ['bg-purple-600', 'text-white'], outlined: ['border', 'border-current', 'text-purple-700', 'dark:text-purple-400'], ring: 'ring-purple-600/50' },
  pink: { filled: ['bg-pink-600', 'text-white'], outlined: ['border', 'border-current', 'text-pink-700', 'dark:text-pink-400'], ring: 'ring-pink-600/50' },
  indigo: { filled: ['bg-indigo-600', 'text-white'], outlined: ['border', 'border-current', 'text-indigo-700', 'dark:text-indigo-400'], ring: 'ring-indigo-600/50' },
  orange: { filled: ['bg-orange-700', 'text-white'], outlined: ['border', 'border-current', 'text-orange-700', 'dark:text-orange-400'], ring: 'ring-orange-700/50' },
  gray: { filled: ['bg-gray-600', 'text-white'], outlined: ['border', 'border-current', 'text-gray-700', 'dark:text-gray-400'], ring: 'ring-gray-600/50' },
  teal: { filled: ['bg-teal-700', 'text-white'], outlined: ['border', 'border-current', 'text-teal-700', 'dark:text-teal-400'], ring: 'ring-teal-700/50' },
};

export function colorClasses(color, status) {
  const palette = EVENT_COLORS[color] || EVENT_COLORS.blue;
  if (status === 'unconfirmed') return palette.outlined;
  // 'rejected' looks like 'unconfirmed' but with a dashed border. Spread so the
  // shared palette.outlined array is never mutated; 'border-dashed' stays a literal
  // (also safelisted in src/styles/harmonia.css) so Tailwind emits it.
  if (status === 'rejected') return [...palette.outlined, 'border-dashed'];
  return palette.filled;
}

// The color-matched selection ring class (fill step at 50% opacity).
export function ringClass(color) {
  return (EVENT_COLORS[color] || EVENT_COLORS.blue).ring;
}
