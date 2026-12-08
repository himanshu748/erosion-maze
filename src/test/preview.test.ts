import { describe, expect, test } from 'vitest';
import { moveBudget } from '../shared/budget';
import { addDays, mondayOf, weekday, type PuzzleDay } from '../shared/date';
import { initAttempt, type AttemptState } from '../shared/engine';
import { generateDetailed } from '../shared/generator';
import { cloneMaze, mazeEquals } from '../shared/maze';
import { previewTomorrow } from '../shared/preview';
import { solve } from '../shared/solver';

function solvedAttempt(day: PuzzleDay): AttemptState {
  const generated = generateDetailed(day, 0);
  if (!generated.ok) throw new Error('fixture maze');
  const { maze, par } = generated.value;
  const route = solve(maze);
  if (route.kind !== 'solved') throw new Error('fixture route');
  return { ...initAttempt(maze, moveBudget(par, weekday(day))), route: route.path };
}

describe('previewTomorrow', () => {
  const tuesday = addDays(mondayOf('2026-12-07' as PuzzleDay), 1);

  test('wears the walked route into a new board without changing today’s maze', () => {
    const attempt = solvedAttempt(tuesday);
    const before = cloneMaze(attempt.maze);
    const preview = previewTomorrow(attempt, tuesday);
    expect(preview?.kind).toBe('evolved');
    if (preview?.kind !== 'evolved') return;
    expect(preview.report.worn.length).toBeGreaterThan(0);
    expect(mazeEquals(attempt.maze, before)).toBe(true);
    expect(solve(preview.maze).kind).toBe('solved');
  });

  test('on Sunday it says a fresh maze starts instead of inventing an eroded board', () => {
    const sunday = addDays(mondayOf('2026-12-07' as PuzzleDay), 6);
    expect(previewTomorrow(solvedAttempt(sunday), sunday)).toEqual({ kind: 'fresh' });
  });
});
