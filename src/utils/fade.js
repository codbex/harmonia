import { watchEdgeFade } from '../common/edge-fade';

export default function (Alpine) {
  Alpine.directive('h-fade', (el, _, { cleanup }) => {
    const fade = watchEdgeFade(el, () => el.getAttribute('data-orientation') !== 'horizontal');

    const observer = new MutationObserver(() => fade.update());
    observer.observe(el, { attributes: true, attributeFilter: ['data-orientation'] });

    cleanup(() => {
      observer.disconnect();
      fade.stop();
    });
  });
}
