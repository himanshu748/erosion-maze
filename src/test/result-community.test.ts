import { reddit, redis } from '@devvit/web/server';
import { createDevvitTest } from '@devvit/test/server/vitest';
import { afterEach, describe, expect, vi } from 'vitest';
import { createAttempts } from '../server/core/attempts';
import { fixedClock } from '../server/core/clock';
import {
  JOINED,
  POSTS,
  dayKey,
  stateKey,
  stateValue,
} from '../server/core/keys';
import { routeToMoves } from '../shared/canonical';
import { encodeMaze } from '../shared/codec/maze';
import { encodeMoves } from '../shared/codec/moves';
import { GRID_SIDE } from '../shared/constants';
import { cutoffMs, MS_PER_DAY } from '../shared/date';
import { serpentine } from '../shared/generator';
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
  await redis.hSet(POSTS, { [POST_ID]: DAY });
  await redis.hSet(dayKey(DAY), {
    active: '0',
    dayNumber: '1',
    'maze:0': encoded.value,
    'par:0': String(solved.par),
    'budget:0': String(budget),
  });
  await redis.set(stateKey(DAY), stateValue('live', 0));
  const pathMoves = routeToMoves(maze.side, solved.path);
  return { pathMoves, solution: encodeMoves(pathMoves) };
}

describe('result card community state', () => {
  test('state returns a streak only for a finished signed-in attempt', async () => {
    const fx = await seedDay();
    const svc = service();
    const clock = fixedClock(NOW);
    const partial = encodeMoves(fx.pathMoves.slice(0, 1));
    await svc.saveProgress('t2_u', POST_ID, { variant: 0, moves: partial }, clock);

    const unfinished = await svc.loadState('t2_u', POST_ID, false, clock);
    expect(unfinished.status).toBe('ok');
    if (unfinished.status !== 'ok') throw new Error('state load rejected');
    expect(unfinished.attempt.kind).toBe('unfinished');
    expect(unfinished.streak).toBeNull();

    const finish = await svc.finishAttempt('t2_u', POST_ID, { variant: 0, moves: fx.solution }, clock);
    expect(finish.status).toBe('ok');
    const finished = await svc.loadState('t2_u', POST_ID, false, clock);
    expect(finished.status).toBe('ok');
    if (finished.status !== 'ok') throw new Error('state load rejected');
    expect(finished.streak).toMatchObject({ current: 1, best: 1 });

    const signedOut = await svc.loadState(undefined, POST_ID, false, clock);
    expect(signedOut.status).toBe('ok');
    if (signedOut.status !== 'ok') throw new Error('state load rejected');
    expect(signedOut.streak).toBeNull();
    expect(signedOut.joined).toBe(false);
  });

  test('join subscribes, sets the flag and is harmless when repeated', async () => {
    await seedDay();
    const subscribe = vi.spyOn(reddit, 'subscribeToCurrentSubreddit').mockResolvedValue(undefined);
    const svc = service();

    const before = await svc.loadState('t2_u', POST_ID, false, fixedClock(NOW));
    expect(before.status).toBe('ok');
    if (before.status !== 'ok') throw new Error('state load rejected');
    expect(before.joined).toBe(false);

    expect(await svc.joinCommunity('t2_u')).toEqual({ status: 'ok' });
    expect(await redis.hGet(JOINED, 't2_u')).toBe('1');
    expect(await svc.joinCommunity('t2_u')).toEqual({ status: 'ok' });
    expect(subscribe).toHaveBeenCalledTimes(2);

    const state = await svc.loadState('t2_u', POST_ID, false, fixedClock(NOW));
    expect(state.status).toBe('ok');
    if (state.status !== 'ok') throw new Error('state load rejected');
    expect(state.joined).toBe(true);
  });

  test('subscribe failure does not set the joined flag', async () => {
    vi.spyOn(reddit, 'subscribeToCurrentSubreddit').mockRejectedValue(new Error('subscribe failed'));
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(await service().joinCommunity('t2_u')).toEqual({ status: 'error' });
    expect(await redis.hGet(JOINED, 't2_u')).toBeUndefined();
  });

  test('a signed-out caller cannot join', async () => {
    expect(await service().joinCommunity(undefined)).toEqual({ status: 'sign_in_required' });
  });
});
