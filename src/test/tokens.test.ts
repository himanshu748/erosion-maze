import { describe, expect, it } from 'vitest';

function channel(hex: string, index: number): number {
  const value = parseInt(hex.slice(index, index + 2), 16) / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  return 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
}

function contrast(a: string, b: string): number {
  const high = Math.max(luminance(a), luminance(b));
  const low = Math.min(luminance(a), luminance(b));
  return (high + 0.05) / (low + 0.05);
}

describe('visual token contrast', () => {
  it('keeps text pairs at or above 4.5 to 1 in both schemes', () => {
    const pairs = [
      ['#f1e7d3', '#1d1a16'],
      ['#b9ad96', '#26221c'],
      ['#1d1a16', '#f4a620'],
      ['#2a2420', '#f4ecdc'],
      ['#6b6052', '#fbf6ea'],
      ['#f4ecdc', '#2a2420'],
    ];
    for (const pair of pairs) {
      const ink = pair[0]!;
      const surface = pair[1]!;
      expect(contrast(ink, surface)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
