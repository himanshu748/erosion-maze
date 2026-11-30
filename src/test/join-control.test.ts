import { describe, expect, it } from 'vitest';
import { joinStateAfterAttempt } from '../shared/join';

describe('join control state', () => {
  it('marks only a confirmed subscription as joined', () => {
    expect(joinStateAfterAttempt(true)).toBe('done');
  });

  it('uses the community fallback after any failed attempt', () => {
    expect(joinStateAfterAttempt(false)).toBe('fallback');
  });
});
