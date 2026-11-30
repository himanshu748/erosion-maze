import type { Move } from './maze';
import { DOWN, LEFT, RIGHT, UP } from './maze';

export function swipeDirection(dx: number, dy: number, threshold = 24): Move | null {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (Math.max(ax, ay) < threshold || ax === ay) return null;
  return ax > ay ? (dx > 0 ? RIGHT : LEFT) : dy > 0 ? DOWN : UP;
}
