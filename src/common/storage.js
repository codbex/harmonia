// localStorage access that never throws. The browser can refuse storage to a document, as in
// an iframe sandboxed without `allow-same-origin`, and there even reading the `localStorage`
// property throws, so a `typeof localStorage` check is no guard. A server runtime has no
// `localStorage` at all, and a full storage refuses a write. All of these land in the `catch`.

// The stored value, or null when there is none or storage cannot be read.
export const readStorage = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

// Returns false when the value could not be saved, so the caller can keep it in memory instead.
export const writeStorage = (key, value) => {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
};
