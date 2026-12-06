import { reddit, redis } from '@devvit/web/server';
import { createDevvitTest } from '@devvit/test/server/vitest';
import { afterEach, describe, expect, vi } from 'vitest';
import { createAttempts } from '../server/core/attempts';
import { fixedClock } from '../server/core/clock';
import {
  POSTS,
  dayKey,
  puzzleKey,
  shareKey,
  stateKey,
  stateValue,
} from '../server/core/keys';
import { routeToMoves } from '../shared/canonical';
import { encodeMaze } from '../shared/codec/maze';
import { encodeMoves } from '../shared/codec/moves';
import { archiveDailyRun, restoreDailyRun } from '../shared/daily-run';
import { GRID_SIDE } from '../shared/constants';
import { cutoffMs, MS_PER_DAY } from '../shared/date';
import { visitedSet } from '../shared/engine';
import { serpentine } from '../shared/generator';
import { formatShare } from '../shared/share';
import { solve } from '../shared/solver';
import { day } from './maze-fixtures';

const test = createDevvitTest();
const DAY = day('2026-11-16');
const POST_ID = 't3_post';
const NOW = cutoffMs(DAY) - MS_PER_DAY + 60_000;

afterEach(() => vi.restoreAllMocks());

function service() {
  return createAttempts({ redis, username: 'testuser', followup: () => {} });
}

async function seedDay() {
  const maze = serpentine(GRID_SIDE, 0, GRID_SIDE * GRID_SIDE - 1);
  const encoded = encodeMaze(maze);
  if (!encoded.ok) throw new Error('fixture maze does not encode');
  const solved = solve(maze);
  if (solved.kind !== 'solved') throw new Error('fixture maze is unsolvable');
  const budget = solved.par + 2;
  const pathMoves = routeToMoves(maze.side, solved.path);
  await redis.hSet(POSTS, { [POST_ID]: DAY });
  await redis.hSet(dayKey(DAY), {
    active: '0',
    dayNumber: '1',
    'maze:0': encoded.value,
    'par:0': String(solved.par),
    'budget:0': String(budget),
  });
  await redis.set(stateKey(DAY), stateValue('live', 0));
  return {
    maze,
    par: solved.par,
    budget,
    path: solved.path,
    solution: encodeMoves(pathMoves),
  };
}

async function finish(fx: Awaited<ReturnType<typeof seedDay>>) {
  const response = await service().finishAttempt(
    't2_u',
    POST_ID,
    { variant: 0, moves: fx.solution },
    fixedClock(NOW)
  );
  expect(response.status).toBe('ok');
}

function commentMock() {
  const comment = {} as Awaited<ReturnType<typeof reddit.submitComment>>;
  return vi.spyOn(reddit, 'submitComment').mockResolvedValue(comment);
}

describe('share comments', () => {
  test('a signed-out caller cannot share', async () => {
    expect(await service().shareResult(undefined, POST_ID, fixedClock(NOW))).toEqual({
      status: 'sign_in_required',
    });
  });

  test('an unfinished attempt cannot share', async () => {
    await seedDay();
    expect(await service().shareResult('t2_u', POST_ID, fixedClock(NOW))).toEqual({
      status: 'not_finished',
    });
  });

  test('ok returns copy text formatted from the replayed route without posting', async () => {
    const fx = await seedDay();
    await finish(fx);
    const submit = commentMock();

    const text = formatShare({
      dayNumber: 1,
      outcome: 'solved',
      cost: fx.par,
      par: fx.par,
      side: fx.maze.side,
      visited: visitedSet(fx.path),
      streak: 1,
    });
    expect(await service().shareResult('t2_u', POST_ID, fixedClock(NOW))).toEqual({
      status: 'ok',
      text,
    });
    expect(submit).not.toHaveBeenCalled();
  });

  test('a second copy returns the same text without a comment or claim', async () => {
    const fx = await seedDay();
    await finish(fx);
    const submit = commentMock();
    const svc = service();

    const first = await svc.shareResult('t2_u', POST_ID, fixedClock(NOW));
    expect(first.status).toBe('ok');
    expect(await svc.shareResult('t2_u', POST_ID, fixedClock(NOW))).toEqual(first);
    expect(submit).not.toHaveBeenCalled();
    expect(await redis.hGet(shareKey(puzzleKey(DAY, 0)), 't2_u')).toBeUndefined();
  });

  test('copy remains available to players with a historical comment receipt', async () => {
    const fx = await seedDay();
    await finish(fx);
    const submit = commentMock();
    const svc = service();
    const key = shareKey(puzzleKey(DAY, 0));

    await redis.hSet(key, { t2_u: '1' });
    expect(await svc.shareResult('t2_u', POST_ID, fixedClock(NOW))).toMatchObject({
      status: 'ok',
    });
    expect(submit).not.toHaveBeenCalled();
    expect(await redis.hGet(key, 't2_u')).toBe('1');
  });
});

describe('shared state restore', () => {
  test('state retains historical comment receipts without treating copies as posts', async () => {
    const fx = await seedDay();
    await finish(fx);
    commentMock();
    const svc = service();

    const before = await svc.loadState('t2_u', POST_ID, true, fixedClock(NOW));
    expect(before).toMatchObject({ status: 'ok', shared: false });

    expect(await svc.shareResult('t2_u', POST_ID, fixedClock(NOW))).toMatchObject({
      status: 'ok',
    });
    expect(await svc.loadState('t2_u', POST_ID, true, fixedClock(NOW))).toMatchObject({ status: 'ok', shared: false });
    await redis.hSet(shareKey(puzzleKey(DAY, 0)), { t2_u: '1' });
    const after = await svc.loadState('t2_u', POST_ID, true, fixedClock(NOW));
    expect(after).toMatchObject({ status: 'ok', shared: true });
  });

  test('a save at the cutoff restores the archive rather than the unsaved finish', async () => {
    const fx = await seedDay();
    const svc = service();
    const live = restoreDailyRun(await svc.loadState('t2_u', POST_ID, true, fixedClock(NOW)));
    if (!live) throw new Error('Expected a live run');
    const response = await svc.finishAttempt('t2_u', POST_ID, { variant: 0, moves: fx.solution }, fixedClock(cutoffMs(DAY)));
    if (response.status !== 'day_closed') throw new Error('Expected a closed day');
    const archive = archiveDailyRun(live, response.attempt ?? { kind: 'none' });
    expect(archive.puzzle.dayStatus).toBe('closed');
    expect(archive.confirmed).toBe(false);
    expect(archive.attempt.outcome).toBeNull();
  });
});
