import { describe, expect, it, vi } from 'vitest';
import { followId } from '../../src/common/follow-id';

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('followId', () => {
  it('gives an element without an id the fallback and reports it', () => {
    const el = document.createElement('div');
    const onChange = vi.fn();
    followId(el, 'generated', onChange);
    expect(el.id).toBe('generated');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('generated');
  });

  it('keeps an id the author wrote and reports it', () => {
    const el = document.createElement('div');
    el.id = 'mine';
    const onChange = vi.fn();
    followId(el, 'generated', onChange);
    expect(el.id).toBe('mine');
    expect(onChange).toHaveBeenCalledWith('mine');
  });

  it('follows an id that changes later', async () => {
    const el = document.createElement('div');
    const onChange = vi.fn();
    followId(el, 'generated', onChange);
    el.id = 'bound';
    await settle();
    expect(onChange).toHaveBeenLastCalledWith('bound');
  });

  it('goes back to the fallback when the id is removed', async () => {
    const el = document.createElement('div');
    el.id = 'mine';
    const onChange = vi.fn();
    followId(el, 'generated', onChange);
    el.removeAttribute('id');
    await settle();
    expect(el.id).toBe('generated');
    expect(onChange).toHaveBeenLastCalledWith('generated');
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('stops following once stopped', async () => {
    const el = document.createElement('div');
    const onChange = vi.fn();
    const stop = followId(el, 'generated', onChange);
    stop();
    el.id = 'bound';
    await settle();
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
