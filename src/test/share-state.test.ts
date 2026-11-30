import { describe, expect, it } from 'vitest';
import { initialShareControlState } from '../shared/share-state';

describe('initial share control state', () => {
  it('restores a posted result as done and an unshared result as idle', () => {
    expect(initialShareControlState(true)).toBe('done');
    expect(initialShareControlState(false)).toBe('idle');
  });
});
