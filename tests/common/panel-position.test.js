import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@floating-ui/dom', () => ({ computePosition: vi.fn() }));

import { computePosition } from '@floating-ui/dom';
import { computePanelPosition } from '../../src/common/panel-position.js';

describe('computePanelPosition', () => {
  let reference;
  let panel;
  let list;

  beforeEach(() => {
    computePosition.mockReset().mockResolvedValue({ x: 10, y: 20 });
    reference = document.createElement('button');
    panel = document.createElement('div');
    list = document.createElement('div');
    panel.appendChild(list);
  });

  it('takes the limits of the last placement off before the panel is measured', () => {
    Object.assign(panel.style, { maxWidth: '300px', maxHeight: '105px', left: '4px' });
    let measured;
    computePosition.mockImplementation((_reference, floating) => {
      measured = { maxWidth: floating.style.maxWidth, maxHeight: floating.style.maxHeight, left: floating.style.left };
      return Promise.resolve({ x: 10, y: 20 });
    });
    computePanelPosition(reference, panel, {});
    expect(measured).toEqual({ maxWidth: '', maxHeight: '', left: '4px' });
  });

  it('hands its arguments on and resolves with the position', async () => {
    const options = { placement: 'bottom-start' };
    await expect(computePanelPosition(reference, panel, options)).resolves.toEqual({ x: 10, y: 20 });
    expect(computePosition).toHaveBeenCalledWith(reference, panel, options);
  });

  it('puts back the scroll positions the browser drops while the limits are off', async () => {
    panel.scrollTop = 30;
    list.scrollTop = 700;
    list.scrollLeft = 5;
    computePosition.mockImplementation(() => {
      panel.scrollTop = 0;
      list.scrollTop = 0;
      list.scrollLeft = 0;
      return Promise.resolve({ x: 10, y: 20 });
    });
    await computePanelPosition(reference, panel, {});
    expect([panel.scrollTop, list.scrollTop, list.scrollLeft]).toEqual([30, 700, 5]);
  });

  it('scrolls nothing that kept its position', async () => {
    list.scrollTop = 700;
    const scrollTo = vi.spyOn(list, 'scrollTo');
    await computePanelPosition(reference, panel, {});
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
