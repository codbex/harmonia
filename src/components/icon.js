import { classListStartsWith } from '../common/class-list';
import { setSvgContent } from './../common/icons';

export default function (Alpine) {
  Alpine.directive('h-icon', (el, { original }, { cleanup }) => {
    if (el.tagName.toLowerCase() !== 'svg') {
      throw new Error(`${original} works only on svg elements`);
    } else if (!el.hasAttribute('role')) {
      throw new Error(`${original} must have a role`);
    } else if (el.getAttribute('role') === 'img' && !el.hasAttribute('aria-labelledby') && !el.hasAttribute('aria-label')) {
      throw new Error(`${original}: svg images with the role of img must have an "aria-label" or "aria-labelledby" attribute`);
    }
    if (!classListStartsWith(el.classList, 'fill-')) {
      el.classList.add('fill-current');
    }
    el.setAttribute('data-slot', 'icon');

    let requestId = 0;
    let linkClasses = [];
    // Attributes the directive wrote for the shown icon, removed before the next one is drawn.
    let renderedAttributes = [];

    const clearContent = () => {
      el.classList.remove(...linkClasses);
      linkClasses = [];
      for (const name of renderedAttributes) el.removeAttribute(name);
      renderedAttributes = [];
      while (el.firstChild) el.removeChild(el.firstChild);
    };

    const renderIcon = () => {
      requestId++;
      // An empty value counts as no value, so an empty link never loads the page itself.
      const url = el.getAttribute('data-link');
      const icon = el.getAttribute('data-icon');
      if (url) {
        const id = requestId;
        fetch(url)
          .then((response) => {
            if (response.status === 200) return response.text();
            console.error(`${original}: could not load "${url}" (HTTP ${response.status})`);
          })
          .then(
            (content) => {
              if (id !== requestId) return;
              // A link that fails to load leaves the icon empty instead of showing the previous one.
              clearContent();
              if (content === undefined) return;
              const parser = new DOMParser();
              const svg = parser.parseFromString(content, 'image/svg+xml');
              for (let a = 0; a < svg.firstElementChild.attributes.length; a++) {
                const { name, value } = svg.firstElementChild.attributes[a];
                if (name === 'class') {
                  const added = value.split(/\s+/).filter((token) => token !== '' && !el.classList.contains(token));
                  el.classList.add(...added);
                  linkClasses = added;
                } else if (!el.hasAttribute(name)) {
                  // An attribute the user wrote on the icon wins over the file's.
                  el.setAttribute(name, value);
                  renderedAttributes.push(name);
                }
              }
              el.append(...svg.firstElementChild.children);
            },
            // Leaving, reloading or stopping the page cuts a pending load short with the same error
            // as a network failure, so neither is reported. The browser shows the failed request itself.
            () => {
              if (id === requestId) clearContent();
            }
          )
          .catch((error) => {
            console.error(error);
          });
      } else if (icon) {
        clearContent();
        const own = new Set(el.getAttributeNames());
        setSvgContent(el, icon);
        renderedAttributes = el.getAttributeNames().filter((name) => !own.has(name));
      } else {
        // An icon has no children of its own, so without a link or a name it is empty.
        clearContent();
      }
    };

    renderIcon();

    const observer = new MutationObserver(renderIcon);
    observer.observe(el, { attributes: true, attributeFilter: ['data-icon', 'data-link'] });

    cleanup(() => {
      observer.disconnect();
    });
  });
}
