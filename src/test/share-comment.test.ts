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

  test('ok posts exactly one comment formatted from the replayed route', async () => {
    const fx = await seedDay();
    await finish(fx);
    const submit = commentMock();

    expect(await service().shareResult('t2_u', POST_ID, fixedClock(NOW))).toEqual({
      status: 'ok',
    });
    const text = formatShare({
      dayNumber: 1,
      outcome: 'solved',
      cost: fx.par,
      par: fx.par,
      side: fx.maze.side,
      visited: visitedSet(fx.path),
      streak: 1,
    });
    expect(submit).toHaveBeenCalledExactlyOnceWith({
      id: POST_ID,
      text,
      runAs: 'USER',
    });
  });

  test('a second share is already_shared and posts no second comment', async () => {
    const fx = await seedDay();
    await finish(fx);
    const submit = commentMock();
    const svc = service();

    expect(await svc.shareResult('t2_u', POST_ID, fixedClock(NOW))).toEqual({
      status: 'ok',
    });
    expect(await svc.shareResult('t2_u', POST_ID, fixedClock(NOW))).toEqual({
      status: 'already_shared',
    });
    expect(submit).toHaveBeenCalledTimes(1);
  });

  test('a comment failure releases the claim and a retry succeeds', async () => {
    const fx = await seedDay();
    await finish(fx);
    const comment = {} as Awaited<ReturnType<typeof reddit.submitComment>>;
    const submit = vi
      .spyOn(reddit, 'submitComment')
      .mockRejectedValueOnce(new Error('comment failed'))
      .mockResolvedValue(comment);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const svc = service();
    const key = shareKey(puzzleKey(DAY, 0));

    expect(await svc.shareResult('t2_u', POST_ID, fixedClock(NOW))).toEqual({
      status: 'error',
    });
    expect(await redis.hGet(key, 't2_u')).toBeUndefined();
    expect(await svc.shareResult('t2_u', POST_ID, fixedClock(NOW))).toEqual({
      status: 'ok',
    });
    expect(submit).toHaveBeenCalledTimes(2);
    expect(await redis.hGet(key, 't2_u')).toBe('1');
  });
});

describe('shared state restore', () => {
  test('state is false before a successful share and true after it', async () => {
    const fx = await seedDay();
    await finish(fx);
    commentMock();
    const svc = service();

    const before = await svc.loadState('t2_u', POST_ID, true, fixedClock(NOW));
    expect(before).toMatchObject({ status: 'ok', shared: false });

    expect(await svc.shareResult('t2_u', POST_ID, fixedClock(NOW))).toEqual({
      status: 'ok',
    });
    const after = await svc.loadState('t2_u', POST_ID, true, fixedClock(NOW));
    expect(after).toMatchObject({ status: 'ok', shared: true });
  });

  test('state is false again when a failed comment releases the claim', async () => {
    const fx = await seedDay();
    await finish(fx);
    vi.spyOn(reddit, 'submitComment').mockRejectedValueOnce(new Error('comment failed'));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const svc = service();

    expect(await svc.shareResult('t2_u', POST_ID, fixedClock(NOW))).toEqual({
      status: 'error',
    });
    const state = await svc.loadState('t2_u', POST_ID, true, fixedClock(NOW));
    expect(state).toMatchObject({ status: 'ok', shared: false });
  });
});
