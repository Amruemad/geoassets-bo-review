// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { StatusIcon } from '../src/pages/assets/StatusShape';

afterEach(cleanup);

// Design 03 symbols s-good, s-maint, s-out: the white ring and the amber outline come from tokens (TASK-014a item 3).
describe('status shapes', () => {
  const strokes = (status: string) => [...render(<StatusIcon status={status} />).container.querySelectorAll('[stroke]')].map((n) => n.getAttribute('stroke'));

  it('draws Good with the ring token and the on-good check', () => {
    expect(strokes('good')).toEqual(['var(--st-ring)', 'var(--on-good)']);
  });
  it('draws Needs maintenance with the amber outline and the dark mark', () => {
    expect(strokes('maint')).toEqual(['var(--maint-line)', 'var(--maint-mark)']);
  });
  it('draws Out of service with the ring token on the square and the cross', () => {
    expect(strokes('out')).toEqual(['var(--st-ring)', 'var(--st-ring)']);
  });
});
