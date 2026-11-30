import { describe, expect, it } from 'vitest';
import { DOWN, LEFT, RIGHT, UP } from '../shared/maze';
import { swipeDirection } from '../shared/swipe';

describe('swipeDirection', () => {
  it('picks the dominant axis past the threshold', () => {
    expect(swipeDirection(0, -30)).toBe(UP);
    expect(swipeDirection(30, 0)).toBe(RIGHT);
    expect(swipeDirection(0, 30)).toBe(DOWN);
    expect(swipeDirection(-30, 0)).toBe(LEFT);
  });

  it('ignores movement below the threshold and diagonal ties', () => {
    expect(swipeDirection(23, 0)).toBeNull();
    expect(swipeDirection(0, -23)).toBeNull();
    expect(swipeDirection(30, 30)).toBeNull();
    expect(swipeDirection(-30, 30)).toBeNull();
  });
});
