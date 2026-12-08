import { addDays, weekday, type PuzzleDay } from './date';
import { visitedSet, type AttemptState } from './engine';
import { evolve } from './erosion';

/**
 * A local preview of the overnight erosion using only one player's route. It writes nothing
 * and never touches the ranked run. The real next board uses every Counted_Route, so the UI
 * must label this as a preview.
 */
export function previewTomorrow(attempt: AttemptState, day: PuzzleDay) {
  const next = addDays(day, 1);
  if (weekday(next) === 0) return { kind: 'fresh' } as const;
  const snapshot = Array<number>(attempt.maze.states.length).fill(0);
  for (const cell of visitedSet(attempt.route)) snapshot[cell] = 1;
  const evolved = evolve(attempt.maze, snapshot, next, 0);
  if (!evolved.ok) return null;
  return { kind: 'evolved', maze: evolved.value.maze, report: evolved.value.report } as const;
}
