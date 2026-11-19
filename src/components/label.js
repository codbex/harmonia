import { findAncestorState } from '../common/ancestor';

export default function (Alpine) {
  Alpine.directive('h-label', (el, _, { cleanup }) => {
    el.classList.add(
      'flex',
      'items-center',
      'gap-2',
      'text-sm',
      'font-medium',
      'select-none',
      'group-data-[disabled=true]:pointer-events-none',
      'group-data-[disabled=true]:opacity-disabled',
      'peer-disabled:cursor-not-allowed',
      'peer-disabled:opacity-disabled',
      "data-[indicator=start]:before:content-['*'_/_'']",
      'data-[indicator=start]:before:text-negative',
      'data-[indicator=start]:before:-me-1',
      'data-[indicator=start]:before:self-start',
      'data-[indicator=start]:[[data-slot=field]:not(:has([required]))_&]:before:hidden',
      "data-[indicator=end]:after:content-['*'_/_'']",
      'data-[indicator=end]:after:text-negative',
      'data-[indicator=end]:after:-ms-1',
      'data-[indicator=end]:after:self-start',
      'data-[indicator=end]:[[data-slot=field]:not(:has([required]))_&]:after:hidden'
    );
    const field = findAncestorState(Alpine, el, '_h_field');
    if (field) {
      el.classList.add('group/field-label', 'peer/field-label', 'w-fit', 'leading-snug', 'group-data-[disabled=true]/field:opacity-disabled');
      el.setAttribute('data-slot', 'field-label');
      field._h_field.register('label', el);
      cleanup(() => field._h_field.unregister('label', el));
    } else {
      el.classList.add('leading-none');
      el.setAttribute('data-slot', 'label');
    }
  });
}
