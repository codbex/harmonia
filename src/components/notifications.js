import { classListStartsWith } from '../common/class-list';
import { activeElement } from '../common/focus-trap';
import { playNotificationSound, startNotificationAudio } from '../common/notification-sound';
import { transitionClose } from '../common/transition-close';
import { getNativeNotificationPermission, isNativeNotificationSupported, requestNativeNotificationPermission, showNativeNotification } from '../utils/native-notifications';
import uuidv4 from '../utils/uuid';

// The Alpine instance the plugin registered on, so code outside a component can reach the store.
let registeredAlpine;

// The notifications an overlay has shown. One that is shown again, by an overlay added to the page later, stays silent.
// One added before any overlay was on the page is not in here yet, so its sound plays when it is first shown.
const shown = new WeakSet();

function getStore() {
  if (!registeredAlpine) {
    throw new Error('Harmonia notifications are not registered yet. Call them once Alpine has started.');
  }
  return registeredAlpine.store('_h_notifications');
}

// The object $notifications returns, also published as Harmonia.notifications and as the module export.
export const notifications = {
  add({ id, template, position, timeout, data, sound } = {}) {
    getStore().push(id, template, position, timeout, data, sound);
  },
  update({ id, data } = {}) {
    getStore().update(id, data);
  },
  remove(id) {
    getStore().remove(id);
  },
  addListener(listener) {
    const store = getStore();
    store.listeners.push(listener);
    return store.listeners[store.listeners.length - 1];
  },
  removeListener(listener) {
    const store = getStore();
    store.listeners = store.listeners.filter((item) => item !== listener);
  },
  native: {
    isSupported: isNativeNotificationSupported,
    getPermission: getNativeNotificationPermission,
    requestPermission: requestNativeNotificationPermission,
    show: showNativeNotification,
  },
};

export default function (Alpine) {
  registeredAlpine = Alpine;
  Alpine.store('_h_notifications', {
    items: [],
    listeners: [],

    push(id, template, position = 'top-right', timeout = 5000, data = {}, sound) {
      if (!template) {
        throw new Error('Notification must have a template ID');
      }
      // An empty id counts as not given, as it does in `update` and `remove`, and gets a generated one.
      // Ids are kept as strings, since the close button reads its id back from the element.
      id = id == null || id === '' ? `hn${uuidv4()}` : String(id);
      // A notification added under the id of a shown one replaces it, so two elements never share an id.
      if (this.items.some((shown) => shown.id === id)) this.remove(id);
      const item = {
        id,
        template,
        position,
        timeout,
        data: Alpine.reactive(data),
        sound,
      };
      this.items.push(item);
      this.listeners.forEach((listener) => {
        if (Object.prototype.hasOwnProperty.call(listener, 'added')) listener.added(item);
      });
    },

    update(id, data) {
      if (id == null || id === '') {
        throw new Error('Cannot update a notification if an ID is not provided');
      }
      id = String(id);
      const index = this.items.findIndex((item) => item.id === id);
      if (index > -1) {
        for (const [key, value] of Object.entries(data)) {
          this.items[index].data[key] = value;
        }
        this.listeners.forEach((listener) => {
          if (Object.prototype.hasOwnProperty.call(listener, 'updated')) listener.updated(id, data);
        });
      } else {
        console.error(`Notification with id "${id}" does not exist`);
      }
    },

    remove(id) {
      if (id == null || id === '') {
        throw new Error('Cannot remove a notification if an ID is not provided');
      }
      id = String(id);
      this.listeners.forEach((listener) => {
        if (Object.prototype.hasOwnProperty.call(listener, 'removed')) listener.removed(id);
      });
      this.items = this.items.filter((n) => n.id !== id);
    },
  });

  Alpine.magic('notifications', () => notifications);

  Alpine.directive('h-notification-overlay', (el, { original }, { cleanup, Alpine }) => {
    if (el.tagName !== 'SECTION') {
      throw new Error(`${original} must be a section element`);
    }
    const notificationTemplates = {};
    el.querySelectorAll('template').forEach((template) => {
      if (!template.hasAttribute('id')) {
        throw new Error('Notification templates must have an ID');
      }
      notificationTemplates[template.getAttribute('id')] = template;
    });
    const toasts = new Map();
    el.classList.add('fixed', 'inset-0', 'z-60', 'pointer-events-none', 'grid', 'grid-rows-2', 'grid-cols-1', 'lg:grid-cols-2', 'xl:grid-cols-3');
    el.setAttribute('tabindex', '-1');
    el.setAttribute('aria-live', 'polite');
    el.setAttribute('aria-atomic', 'false');
    el.setAttribute('data-slot', 'notification-overlay');

    const commonListClasses = ['flex', 'flex-col', 'py-4', 'p-10', 'gap-4', 'overflow-visible', 'size-full'];
    const commonTopClasses = ['mask-[linear-gradient(to_bottom,black_85%,transparent)]', 'row-1'];
    const commonBottomClasses = ['mask-[linear-gradient(to_top,black_85%,transparent)]', 'row-2'];

    // Below lg the side lists hide once empty.
    // The toasts in them move to a center list when the breakpoint listener runs, and a browser can apply the narrower width a frame earlier.
    // Hidden at once, a list would drop the focus of a control inside its toast before the move could keep it.
    const olTopLeft = document.createElement('ol');
    olTopLeft.classList.add(...commonListClasses, ...commonTopClasses, 'max-lg:empty:hidden', 'items-start');
    olTopLeft.setAttribute('tabindex', '-1');
    el.appendChild(olTopLeft);

    const olTopCenter = document.createElement('ol');
    olTopCenter.classList.add(...commonListClasses, ...commonTopClasses, 'lg:col-2', 'items-center');
    olTopCenter.setAttribute('tabindex', '-1');
    el.appendChild(olTopCenter);

    const olTopRight = document.createElement('ol');
    olTopRight.classList.add(...commonListClasses, ...commonTopClasses, 'max-lg:empty:hidden', 'lg:col-2', 'xl:col-3', 'items-end');
    olTopRight.setAttribute('tabindex', '-1');
    el.appendChild(olTopRight);

    const olBottomLeft = document.createElement('ol');
    olBottomLeft.classList.add(...commonListClasses, ...commonBottomClasses, 'max-lg:empty:hidden', 'items-start', 'justify-end');
    olBottomLeft.setAttribute('tabindex', '-1');
    el.appendChild(olBottomLeft);

    const olBottomCenter = document.createElement('ol');
    olBottomCenter.classList.add(...commonListClasses, ...commonBottomClasses, 'lg:col-2', 'items-center', 'justify-end');
    olBottomCenter.setAttribute('tabindex', '-1');
    el.appendChild(olBottomCenter);

    const olBottomRight = document.createElement('ol');
    olBottomRight.classList.add(...commonListClasses, ...commonBottomClasses, 'max-lg:empty:hidden', 'lg:col-2', 'xl:col-3', 'items-end', 'justify-end');
    olBottomRight.setAttribute('tabindex', '-1');
    el.appendChild(olBottomRight);

    let keptSounds = [];
    // The sounds on the next interaction get the browser ready to play. A browser that allows audio only during
    // an interaction then plays the sounds that follow, also those that come long after the user last interacted.
    const soundsToStart = new Set();
    let retrying = false;
    let listening = false;
    const interactions = ['pointerdown', 'pointerup', 'keydown'];

    function soundWaits() {
      const value = el.getAttribute('data-sound-wait');
      return value !== null && value !== 'false';
    }

    // The overlay's data-sound default. Empty or 'true' means that we should use the built-in chime, 'false' or no attribute means play nothing and anything else means that we should use the audio file URL.
    function defaultSound() {
      if (!el.hasAttribute('data-sound')) return null;
      const value = el.getAttribute('data-sound');
      if (value === '' || value === 'true') return true;
      return value === 'false' ? null : value;
    }

    function updateListening() {
      const needed = keptSounds.length > 0 || soundsToStart.size > 0;
      if (needed === listening) return;
      listening = needed;
      interactions.forEach((type) => {
        if (needed) window.addEventListener(type, onInteraction, true);
        else window.removeEventListener(type, onInteraction, true);
      });
    }

    function dropKeptSounds(test) {
      keptSounds = keptSounds.filter((kept) => !test(kept));
      updateListening();
    }

    function onInteraction() {
      // Escape, a touch before it ends and a scripted event do not let the page play audio.
      if (!navigator.userActivation.isActive) return;
      // Before a kept sound plays, so a kept chime is the newest one and not taken for a chime from before this interaction.
      if (soundsToStart.size) {
        soundsToStart.forEach((sound) => startNotificationAudio(sound));
        soundsToStart.clear();
        updateListening();
      }
      if (retrying) return;
      // An audio file that is still loading was allowed to play. Played again here, it would sound twice.
      const kept = keptSounds.findLast((entry) => !entry.loading);
      if (!kept) return;
      retrying = true;
      playNotificationSound(kept.sound).then((blocked) => {
        retrying = false;
        if (!blocked) dropKeptSounds(() => true);
      });
    }

    function playSound(id, sound) {
      const waits = soundWaits();
      // The browser refuses an audio file at once, so one whose `play()` has not answered yet is loading.
      // The chime has no such state. A blocked chime gets no answer until its audio output starts.
      const entry = { id, sound, loading: typeof sound === 'string' };
      // Kept before the browser answers, so an interaction while it decides still plays the sound.
      if (waits) keptSounds.push(entry);
      soundsToStart.add(sound);
      updateListening();
      playNotificationSound(sound).then((blocked) => {
        entry.loading = false;
        if (waits && !blocked) dropKeptSounds((kept) => kept === entry);
      });
    }

    let isLarge = true;
    let isExtraLarge = true;

    // The list and the exit direction a position gets at the current width.
    function placementFor(position) {
      if (!isExtraLarge && !isLarge) {
        position = position.startsWith('top-') ? 'top-center' : 'bottom-center';
      } else if (!isExtraLarge) {
        if (position === 'top-center') position = 'top-right';
        else if (position === 'bottom-center') position = 'bottom-right';
      }
      if (position === 'top-left') return [olTopLeft, '-translate-x-full'];
      if (position === 'top-center') return [olTopCenter, '-translate-y-full'];
      if (position === 'top-right') return [olTopRight, 'translate-x-full'];
      if (position === 'bottom-left') return [olBottomLeft, '-translate-x-full'];
      if (position === 'bottom-center') return [olBottomCenter, 'translate-y-full'];
      return [olBottomRight, 'translate-x-full'];
    }

    // Shown toasts follow the width. Alpine takes a node removed and added in
    // one batch as a move, so a moved toast keeps its state.
    function placeToasts() {
      Alpine.store('_h_notifications').items.forEach((item) => {
        const element = toasts.get(item.id);
        if (!element) return;
        const [list, animationClass] = placementFor(item.position);
        element._h_animation_class = animationClass;
        if (element.parentElement !== list) {
          // A moved node loses focus, so a control focused inside the toast gets it back.
          const focused = activeElement();
          list.appendChild(element);
          if (element.contains(focused)) focused.focus({ preventScroll: true });
        }
      });
    }

    // The lists are laid out with the `lg:` and `xl:` variants, which apply from exactly their breakpoint.
    // These queries are the ones `max-lg:` and `max-xl:` compile to, so the overlay and its layout change at the same width.
    const belowLarge = window.matchMedia(`(width < ${getComputedStyle(el).getPropertyValue('--breakpoint-lg').trim()})`);
    const belowExtraLarge = window.matchMedia(`(width < ${getComputedStyle(el).getPropertyValue('--breakpoint-xl').trim()})`);

    function onBreakpointChange() {
      isLarge = !belowLarge.matches;
      isExtraLarge = !belowExtraLarge.matches;
      placeToasts();
    }
    belowLarge.addEventListener('change', onBreakpointChange);
    belowExtraLarge.addEventListener('change', onBreakpointChange);
    onBreakpointChange();

    const listener = {
      added(item) {
        const clone = notificationTemplates[item.template].content.firstElementChild.cloneNode(true);
        clone.classList.add('transform', 'transition-all', 'motion-reduce:transition-none', 'duration-300', 'ease-out', 'opacity-0');
        clone.setAttribute('id', item.id);
        Alpine.addScopeToNode(clone, item.data);
        const [list, animationClass] = placementFor(item.position);
        clone._h_animation_class = animationClass;
        clone.classList.add(animationClass);
        list.appendChild(clone);
        toasts.set(item.id, clone);
        Alpine.initTree(clone);
        Alpine.nextTick(() => {
          // Reading 'offsetHeight' forces the browser to apply pending styles first.
          // This guarantees that the animation will always happen.
          clone.offsetHeight;
          // The class the toast entered with. A width change since then may have given it another one to leave with.
          clone.classList.remove(animationClass, 'opacity-0');
        });
        if (item.timeout > 0) {
          setTimeout(() => {
            // A notification added again under this id replaced the toast and runs a timer of its own.
            if (toasts.get(item.id) === clone) Alpine.store('_h_notifications').remove(item.id);
          }, item.timeout);
        }
        // The store hands a replayed item over as a reactive proxy, and a new one as the object itself.
        const notification = Alpine.raw(item);
        if (!shown.has(notification)) {
          shown.add(notification);
          // The per-notification sound wins. Without one, the overlay's data-sound sets the default.
          let sound = null;
          if (item.sound === true || (typeof item.sound === 'string' && item.sound !== '')) {
            sound = item.sound;
          } else if (item.sound !== false) {
            sound = defaultSound();
          }
          if (sound !== null) playSound(item.id, sound);
        }
      },
      removed(id) {
        dropKeptSounds((kept) => kept.id === id);
        const element = toasts.get(id);
        if (element) {
          toasts.delete(id);
          // A leaving toast gives up its id, so one added again under it is the only element that carries it.
          element.removeAttribute('id');
          // A close button that an `x-if` renders into the toast from here on finds no id and has nothing to close.
          element._h_leaving = true;
          // The isConnected guard makes finish idempotent between the fade's
          // transitionend and the fallback timer, whichever comes second.
          const finish = () => {
            if (element.isConnected) {
              Alpine.destroyTree(element);
              element.remove();
            }
          };
          if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            // In a later task, so the click that closed the toast still reaches the
            // other click listeners of its button. A microtask would run between two of them.
            setTimeout(finish);
          } else {
            // The toast fades for 300ms, longer than the fades the default fallback is timed for.
            const closer = transitionClose(element, finish, 350);
            // pointer-events-none from the first frame of the fade, so the
            // departing toast stops swallowing clicks aimed at the page.
            element.classList.add(element._h_animation_class, 'opacity-0', 'pointer-events-none');
            closer.schedule();
          }
        }
      },
    };
    // An overlay with a default sound gets the browser ready for it at the user's first interaction,
    // so even the first notification that comes long after it plays its sound.
    const sound = defaultSound();
    if (sound !== null) {
      soundsToStart.add(sound);
      updateListening();
    }
    Alpine.store('_h_notifications').listeners.push(listener);
    if (Alpine.store('_h_notifications').items.length) {
      Alpine.store('_h_notifications').items.forEach((item) => {
        // One an earlier overlay showed stays silent. The user already got it once.
        listener.added(item);
      });
    }

    cleanup(() => {
      soundsToStart.clear();
      dropKeptSounds(() => true);
      belowLarge.removeEventListener('change', onBreakpointChange);
      belowExtraLarge.removeEventListener('change', onBreakpointChange);
      const store = Alpine.store('_h_notifications');
      const index = store.listeners.indexOf(listener);
      if (index !== -1) store.listeners.splice(index, 1);
      [olTopLeft, olTopCenter, olTopRight, olBottomLeft, olBottomCenter, olBottomRight].forEach((ol) => {
        while (ol.firstElementChild) {
          const clone = ol.firstElementChild;
          Alpine.destroyTree(clone);
          clone.remove();
        }
      });
      toasts.clear();
    });
  });

  Alpine.directive('h-notification-list', (el, { original }) => {
    if (el.tagName !== 'OL' && el.tagName !== 'UL') {
      throw new Error(`${original} must be a list element`);
    }
    // The last rendered item drops the divide-y border, see h-list.
    el.classList.add('flex', 'flex-col', 'divide-solid', 'divide-y', '*:last-rendered:border-b-0');
    el.setAttribute('data-slot', 'notification-list');
    el.setAttribute('role', 'group');
  });

  Alpine.directive('h-notification', (el, { original, modifiers }) => {
    if (el.tagName !== 'LI') {
      throw new Error(`${original} must be a list item element`);
    }
    el.classList.add('pointer-events-auto', 'p-3', 'flex', 'gap-2');
    if (modifiers.includes('floating')) {
      el.classList.add('rounded-lg', 'data-[variant=toast]:rounded-full', 'data-[variant=toast]:py-2', 'border', 'shadow-lg', 'bg-popover', 'text-popover-foreground');
    } else {
      el.classList.add('data-[unread=true]:border-l-warning', 'data-[unread=true]:border-l-3');
    }
    el.setAttribute('data-slot', 'notification');
    el.setAttribute('role', 'alert');
  });

  Alpine.directive('h-notification-media', (el) => {
    if (!classListStartsWith(el.classList, 'items-')) {
      el.classList.add('items-center');
    }
    if (!classListStartsWith(el.classList, 'justify-')) {
      el.classList.add('justify-center');
    }
    el.classList.add('flex', 'flex-col', 'svg-defaults', '[&>svg]:text-current');
    el.setAttribute('data-slot', 'notification-media');
  });

  Alpine.directive('h-notification-title', (el) => {
    el.classList.add('line-clamp-1', 'text-sm', 'font-medium', 'tracking-tight');
    el.setAttribute('data-slot', 'notification-title');
  });

  Alpine.directive('h-notification-description', (el) => {
    el.classList.add('text-muted-foreground', 'text-sm', 'font-medium', '[&_p]:leading-relaxed');
    el.setAttribute('data-slot', 'notification-description');
  });

  Alpine.directive('h-notification-actions', (el) => {
    if (!classListStartsWith(el.classList, 'justify-')) {
      el.classList.add('[&[data-orientation=vertical]]:justify-center');
    }
    el.classList.add('flex', 'gap-2', 'data-[orientation=vertical]:flex-col');
    el.setAttribute('data-slot', 'notification-actions');
  });

  Alpine.directive('h-notification-close', (el, { original }, { cleanup, Alpine }) => {
    if (!el.hasAttribute('data-slot')) el.setAttribute('data-slot', 'notification-close');
    let nId;
    let leaving;
    function close() {
      Alpine.store('_h_notifications').remove(nId);
    }
    Alpine.findClosest(el.parentElement, (parent) => {
      if (parent.getAttribute('data-slot') === 'notification') {
        nId = parent.id;
        leaving = parent._h_leaving;
        return true;
      }
      return false;
    });
    if (nId) {
      el.addEventListener('click', close);
      cleanup(() => {
        el.removeEventListener('click', close);
      });
    } else if (!leaving) {
      console.error(`${original} must be inside a notification with an id`);
    }
  });
}
