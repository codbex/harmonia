// Takes control of the fixture pages as soon as it activates, so a test does
// not have to reload the page before the worker controls it.
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
