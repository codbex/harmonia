export default function (Alpine) {
  Alpine.directive('h-include', (el, { original, modifiers, expression }, { evaluateLater, effect, cleanup, Alpine }) => {
    const getUrl = evaluateLater(expression);
    // Counts the loads started. A load that ends after the path changed or the element was removed
    // carries an older count and is dropped, so it is neither inserted nor reported by an event.
    let requestId = 0;

    // Inline scripts run synchronously on append and must not be awaited:
    // yielding to a microtask between the fragment's insertion and its scripts
    // lets Alpine's mutation observer initialize the new tree first, so only
    // registrations from the first script would be visible to it. Only external
    // scripts return a promise (their load is inherently asynchronous).
    function executeScript(oldScript) {
      const newScript = document.createElement('script');

      // Copy attributes
      for (const attr of oldScript.attributes) {
        newScript.setAttribute(attr.name, attr.value);
      }

      if (oldScript.src) {
        const loaded = new Promise((resolve, reject) => {
          newScript.onload = resolve;
          newScript.onerror = reject;
        });
        newScript.src = oldScript.src;
        el.appendChild(newScript);
        return loaded;
      }

      newScript.textContent = oldScript.textContent;
      el.appendChild(newScript);
    }

    function initTree() {
      for (let i = 0; i < el.children.length; i++) {
        if (el.children[i].tagName !== 'SCRIPT') Alpine.initTree(el.children[i]);
      }
    }
    function destroyTree() {
      if (el.children.length) {
        for (let i = 0; i < el.children.length; i++) {
          if (el.children[i].tagName !== 'SCRIPT') Alpine.destroyTree(el.children[i]);
        }
      }
    }

    function getHtml(url) {
      // Resolved against the document's base URL, as `fetch` resolves it, so a `<base>` on another origin cannot take a relative path there.
      const parsed = new URL(url, document.baseURI);

      if (parsed.origin === window.location.origin) {
        const id = requestId;
        const dispatchError = (error) => {
          if (id === requestId) el.dispatchEvent(new CustomEvent('fragment:error', { bubbles: false, detail: { url, status: error.status, error } }));
        };
        fetch(url)
          .then((response) => {
            if (response.status === 200) return response.text();
            // Logged for a dropped load too, since the file could not be loaded either way.
            console.error(`${original}: could not load "${url}" (HTTP ${response.status})`);
            throw response;
          })
          .then(
            async (content) => {
              if (id !== requestId) return;
              if (el.getAttribute('data-js') === 'true' || modifiers.includes('js')) {
                const container = document.createElement('div');
                container.innerHTML = content;

                const scripts = [...container.querySelectorAll('script')];

                // Remove scripts from the container
                scripts.forEach((script) => script.remove());

                // Append HTML first
                while (container.childNodes.length > 0) {
                  el.appendChild(container.childNodes[0]);
                }

                // Execute scripts sequentially (awaiting only external ones)
                for (const oldScript of scripts) {
                  const loaded = executeScript(oldScript);
                  if (loaded) {
                    await loaded;
                    // The path changed while the script file was loading, so the rest of this
                    // fragment's scripts must not run in the element that now holds another one.
                    if (id !== requestId) return;
                  }
                }
              } else {
                el.innerHTML = content;
              }
              // Initialize the new elements with Alpine
              initTree();

              el.dispatchEvent(new CustomEvent('fragment:loaded', { bubbles: false, detail: { url } }));
            },
            // Leaving, reloading or stopping the page cuts a pending load short with the same error
            // as a network failure, so neither is logged. The browser shows the failed request itself.
            dispatchError
          )
          .catch((error) => {
            // A script that fails to load rejects with its error event, which leaving or stopping the
            // page fires too, so it is not logged either. The browser reports the failed load itself.
            if (!(error instanceof Event)) console.error(error);
            dispatchError(error);
          });
      } else {
        throw new Error(`${original}: external requests not allowed`);
      }
    }

    effect(() => {
      getUrl((url) => {
        requestId++;
        destroyTree();
        el.innerHTML = '';
        if (url) getHtml(url);
      });
    });

    cleanup(() => {
      requestId++;
      destroyTree();
    });
  }).before('bind');
}
