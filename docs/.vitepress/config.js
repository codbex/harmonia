import { createRequire } from 'node:module';
import { defineConfig } from 'vitepress';
import pkg from '../../package.json' with { type: 'json' };

// The agent docs generator is CommonJS. It decides what is written for coding
// agents only - a page's "## Agent Notes" section and the guides marked `skillOnly`.
const { stripAgentNotes, AGENT_NOTES, GUIDES } = createRequire(import.meta.url)('../../scripts/generate-agent-docs.cjs');

const { version } = pkg;
const basePath = '/harmonia/'; // Also in component-container.js
const siteUrl = 'https://codbex.com/harmonia/';
// Harmonia's files and the docs' own scripts keep their names from build to build, and the host caches them for minutes.
// A query new to each build makes a page load the files deployed with it, never a copy cached from the previous deploy.
// `component-container.js` passes its own query on to harmonia.css.
const buildQuery = `?v=${Date.now().toString(36)}`;

const agentNotesHeading = new RegExp(`^## ${AGENT_NOTES}$`, 'm');
const agentNotesNotice = '::: info Not published\nThis section ships in the agent skill only. The built site leaves it out.\n:::';

// https://vitepress.dev/reference/site-config
const config = defineConfig({
  title: 'Harmonia',
  description: 'UI Component Library',
  base: basePath,
  themeConfig: {
    search: {
      provider: 'local',
    },
    // List H3 headings too, so every example under "## Examples" shows up in "On this page".
    outline: { level: [2, 3] },
    // https://vitepress.dev/reference/default-theme-config
    logo: '/logo/harmonia-circle.svg',
    nav: [
      { text: 'Home', link: '/' },
      { text: 'Components', link: '/components' },
      { text: 'Charts', link: '/charts' },
      { text: `v${version}`, link: `https://www.npmjs.com/package/@codbex/harmonia/v/${version}` },
    ],

    sidebar: [
      {
        text: 'Get started',
        items: [
          { text: 'Installation', link: '/installation' },
          { text: 'Dark Mode', link: '/dark-mode' },
          { text: 'Theme Customization', link: '/custom-themes' },
          { text: 'Theme Generator', link: '/theming/generator.html', target: '_self' },
          { text: 'Extend Utility Classes', link: '/extend-utility-classes' },
          { text: 'Testing', link: '/testing' },
          { text: 'Coding Agents', link: '/agent-skill' },
          { text: 'Versioning and Support', link: '/versioning-and-support' },
          { text: 'RTL Support', link: '/rtl-support' },
        ],
      },
      {
        text: 'Components',
        link: '/components',
        items: [
          { text: 'Accordion', link: '/components/accordion' },
          { text: 'Activity', link: '/components/activity' },
          { text: 'Alert', link: '/components/alert' },
          { text: 'Audio Player', link: '/components/audio-player' },
          { text: 'Avatar', link: '/components/avatar' },
          { text: 'Backdrop', link: '/components/backdrop' },
          { text: 'Badge', link: '/components/badge' },
          { text: 'Bottom Navigation', link: '/components/bottom-nav' },
          { text: 'Breadcrumb', link: '/components/breadcrumb' },
          { text: 'Bubble', link: '/components/bubble' },
          { text: 'Button', link: '/components/button' },
          { text: 'Button Group', link: '/components/button-group' },
          { text: 'Card', link: '/components/card' },
          { text: 'Carousel', link: '/components/carousel' },
          { text: 'Checkbox', link: '/components/checkbox' },
          { text: 'Chip', link: '/components/chip' },
          { text: 'Code Block', link: '/components/code-block' },
          { text: 'Combobox', link: '/components/combobox' },
          // Date & time components grouped together
          { text: 'Calendar', link: '/components/calendar' },
          { text: 'Calendar (Inline)', link: '/components/inline-calendar' },
          { text: 'Date Picker', link: '/components/date-picker' },
          { text: 'Date Time Picker', link: '/components/datetime-picker' },
          { text: 'Month Picker', link: '/components/month-picker' },
          { text: 'Slot Picker', link: '/components/slot-picker' },
          { text: 'Time Picker', link: '/components/time-picker' },
          { text: 'Week Picker', link: '/components/week-picker' },
          { text: 'Dialog', link: '/components/dialog' },
          { text: 'Expansion Panel', link: '/components/expansion-panel' },
          { text: 'Fieldset', link: '/components/fieldset' },
          { text: 'File Upload', link: '/components/file-upload' },
          { text: 'Floating Action Button', link: '/components/fab' },
          { text: 'Icon', link: '/components/icon' },
          { text: 'Info Page', link: '/components/info-page' },
          { text: 'Input', link: '/components/input' },
          { text: 'Input Group', link: '/components/input-group' },
          { text: 'Input Number', link: '/components/input-number' },
          { text: 'Input OTP', link: '/components/otp' },
          { text: 'Label', link: '/components/label' },
          { text: 'List', link: '/components/list' },
          { text: 'Listbox', link: '/components/listbox' },
          { text: 'Menu', link: '/components/menu' },
          { text: 'Menubar', link: '/components/menubar' },
          { text: 'Navigation Menu', link: '/components/navigation-menu' },
          { text: 'Notifications', link: '/components/notifications' },
          { text: 'Pagination', link: '/components/pagination' },
          { text: 'Popover', link: '/components/popover' },
          { text: 'Progress', link: '/components/progress' },
          { text: 'Radio', link: '/components/radio' },
          { text: 'Range', link: '/components/range' },
          { text: 'Rating', link: '/components/rating' },
          { text: 'Select', link: '/components/select' },
          { text: 'Separator', link: '/components/separator' },
          { text: 'Sheet', link: '/components/sheet' },
          { text: 'Sidebar', link: '/components/sidebar' },
          { text: 'Skeleton', link: '/components/skeleton' },
          { text: 'Spinner', link: '/components/spinner' },
          { text: 'Step Indicator', link: '/components/step-indicator' },
          { text: 'Switch', link: '/components/switch' },
          { text: 'Table', link: '/components/table' },
          { text: 'Tabs', link: '/components/tabs' },
          { text: 'Tag', link: '/components/tag' },
          { text: 'Text', link: '/components/text' },
          { text: 'Textarea', link: '/components/textarea' },
          { text: 'Tile', link: '/components/tile' },
          { text: 'Toolbar', link: '/components/toolbar' },
          { text: 'Tooltip', link: '/components/tooltip' },
          { text: 'Tree', link: '/components/tree' },
        ],
      },
      {
        text: 'Charts',
        link: '/charts',
        items: [
          { text: 'Bar', link: '/charts/bar' },
          { text: 'Line', link: '/charts/line' },
          { text: 'Area', link: '/charts/area' },
          { text: 'Scatter', link: '/charts/scatter' },
          { text: 'Pie', link: '/charts/pie' },
          { text: 'Doughnut', link: '/charts/doughnut' },
          { text: 'Polar Area', link: '/charts/polar-area' },
          { text: 'Radar', link: '/charts/radar' },
        ],
      },
      {
        text: 'Layouts',
        items: [{ text: 'Split', link: '/layouts/split' }],
      },
      {
        text: 'Utilities',
        items: [
          { text: 'Breakpoint Listener', link: '/utilities/breakpoint-listener' },
          { text: 'Chart Export', link: '/utilities/chart-export' },
          { text: 'Date Format', link: '/utilities/date-format' },
          { text: 'Fade', link: '/utilities/fade' },
          { text: 'Focus', link: '/utilities/focus' },
          { text: 'Include', link: '/utilities/include' },
          { text: 'Native Notifications', link: '/utilities/native-notifications' },
          { text: 'Responsive', link: '/utilities/responsive' },
          { text: 'Scroll Area', link: '/utilities/scroll-area' },
          { text: 'Template', link: '/utilities/template' },
          { text: 'Theme', link: '/utilities/theme' },
        ],
      },
      {
        text: 'Plugins',
        items: [
          { text: 'i18next', link: '/plugins/i18next' },
          { text: 'Lucide', link: '/plugins/lucide' },
        ],
      },
      {
        text: 'Utility classes',
        link: '/utility-classes',
        items: [
          { text: 'Display', link: '/utility-classes/display' },
          { text: 'Flex Layout', link: '/utility-classes/flex' },
          { text: 'Grid layout', link: '/utility-classes/grid' },
          { text: 'Align Items', link: '/utility-classes/align-items' },
          { text: 'Align Self', link: '/utility-classes/align-self' },
          { text: 'Align Content', link: '/utility-classes/align-content' },
          { text: 'Justify Content', link: '/utility-classes/justify' },
          { text: 'Place Content', link: '/utility-classes/place-content' },
          { text: 'Gap', link: '/utility-classes/gap' },
          { text: 'Margins & Paddings', link: '/utility-classes/margins-paddings' },
          { text: 'Width & Height', link: '/utility-classes/width-height' },
          { text: 'Aspect Ratio', link: '/utility-classes/aspect-ratio' },
          { text: 'Tile container', link: '/utility-classes/tile' },
          { text: 'Position', link: '/utility-classes/position' },
          { text: 'Z-Index', link: '/utility-classes/z-index' },
          { text: 'Overflow', link: '/utility-classes/overflow' },
          { text: 'Text', link: '/utility-classes/text' },
          { text: 'Color', link: '/utility-classes/color' },
          { text: 'Border', link: '/utility-classes/border' },
          { text: 'Shadow', link: '/utility-classes/shadow' },
          { text: 'Focus Indicator', link: '/utility-classes/focus-indicator' },
          { text: 'Opacity', link: '/utility-classes/opacity' },
          { text: 'Cursor', link: '/utility-classes/cursor' },
          { text: 'Background', link: '/utility-classes/background' },
          { text: 'Images', link: '/utility-classes/images' },
          { text: 'Animations', link: '/utility-classes/animations' },
          { text: 'Rotate', link: '/utility-classes/rotate' },
          { text: 'Backdrop Blur', link: '/utility-classes/backdrop-blur' },
          { text: 'Masks', link: '/utility-classes/masks' },
        ],
      },
    ],

    socialLinks: [{ icon: 'github', link: 'https://github.com/codbex/harmonia' }],
  },
  head: [
    ['link', { rel: 'icon', href: `${basePath}favicon.ico` }],
    // Mirror VitePress's stored appearance into Harmonia's color-scheme key BEFORE
    // harmonia.js runs, so Harmonia's own init applies the same scheme instead of
    // re-deriving it from the system and clobbering what VitePress set. VitePress is
    // the single source of truth for the docs; the runtime watcher in the theme keeps
    // the two in sync after toggles (and the shared key propagates to template iframes).
    ['script', {}, "try{var a=localStorage.getItem('vitepress-theme-appearance');if(a==='dark'||a==='light'||a==='auto')localStorage.setItem('codbex.harmonia.colorMode',a);}catch(e){}"],
    ['script', { src: `${basePath}js/component-container.js${buildQuery}`, type: 'module' }],
    ['script', { src: `${basePath}js/svg-icon.js${buildQuery}`, type: 'module' }],
    ['script', { src: `${basePath}lib/node_modules/lucide/dist/umd/lucide.min.js`, type: 'text/javascript' }],
    ['script', { src: `${basePath}lib/node_modules/i18next/dist/umd/i18next.min.js`, type: 'text/javascript' }],
    ['script', { src: `${basePath}js/i18next-demo.js${buildQuery}`, type: 'text/javascript' }],
    // Harmonia must come BEFORE Alpine. In `vitepress dev` these tags are inserted at
    // runtime and execute in this order (`defer` has no effect on an inserted script),
    // so Alpine listed first would start and dispatch `alpine:init` before Harmonia
    // registers its plugins, and a live example initialized in that window would keep
    // its `x-h-*` attributes inert. The built site inlines the tags, where the deferred
    // Alpine runs after these synchronous scripts regardless of their position.
    ['script', { src: `${basePath}lib/node_modules/@codbex/harmonia/dist/harmonia.js${buildQuery}`, type: 'text/javascript' }],
    ['script', { src: `${basePath}lib/node_modules/@codbex/harmonia/dist/harmonia-lucide.js${buildQuery}`, type: 'text/javascript' }],
    ['script', { src: `${basePath}lib/node_modules/@codbex/harmonia/dist/harmonia-i18next.js${buildQuery}`, type: 'text/javascript' }],
    ['script', { src: `${basePath}lib/node_modules/alpinejs/dist/cdn.min.js`, defer: true, type: 'text/javascript' }],
    // harmonia.css is intentionally NOT loaded globally: its full ruleset clashes with
    // VitePress's theme. Each live example loads it inside its own shadow root instead
    // (docs/public/js/component-container.js), and that same file lifts Tailwind's
    // document-scoped `@property --tw-*` registrations up to the page so the shadow
    // examples' var(--tw-*)-driven utilities work.
    ['link', { href: `${basePath}fonts.css`, rel: 'stylesheet' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: 'Harmonia' }],
    ['meta', { property: 'og:title', content: 'Harmonia - A Modern UI Component Library for Alpine.js' }],
    ['meta', { property: 'og:description', content: 'Build polished, accessible interfaces in minutes. A comprehensive, beautifully themed component set that brings the power of Tailwind CSS to Alpine.js, with no build step required.' }],
    ['meta', { property: 'og:url', content: siteUrl }],
    ['meta', { property: 'og:image', content: `${siteUrl}preview.png` }],
    ['meta', { property: 'og:image:width', content: '1200' }],
    ['meta', { property: 'og:image:height', content: '628' }],
    ['meta', { property: 'og:image:alt', content: 'Harmonia - A Modern UI Component Library for Alpine.js' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['meta', { name: 'twitter:title', content: 'Harmonia - A Modern UI Component Library for Alpine.js' }],
    ['meta', { name: 'twitter:description', content: 'Build polished, accessible interfaces in minutes. A comprehensive, beautifully themed component set that brings the power of Tailwind CSS to Alpine.js, with no build step required.' }],
    ['meta', { name: 'twitter:image', content: `${siteUrl}preview.png` }],
  ],
  vue: {
    template: {
      compilerOptions: {
        isCustomElement: (tag) => tag === 'component-container' || tag === 'svg-icon',
      },
    },
  },
  vite: {
    plugins: [
      {
        name: 'replace-placeholder',
        enforce: 'pre',
        transform(code, id) {
          if (id.endsWith('.md')) {
            return code.replace(/__H_VER__/g, version);
          }
        },
      },
    ],
  },
});

// Content for coding agents ships in the skill and is left out of the built
// site. The dev server keeps it, so its examples can be previewed. VitePress
// calls this with the command it runs, `build` or `serve`.
export default ({ command }) => ({
  ...config,
  srcExclude: command === 'build' ? GUIDES.filter((guide) => guide.skillOnly).map((guide) => `${guide.slug}.md`) : [],
  markdown: {
    config(md) {
      // Done in the renderer and not in a Vite transform, because the local search renders each page's file with this renderer too.
      md.core.ruler.before('normalize', 'agent-notes', (state) => {
        state.src = command === 'build' ? stripAgentNotes(state.src) : state.src.replace(agentNotesHeading, `$&\n\n${agentNotesNotice}`);
      });
    },
  },
});
