import { redis } from '@devvit/web/server';
import { createDevvitTest } from '@devvit/test/server/vitest';
import { describe, expect } from 'vitest';
import { createAttempts } from '../server/core/attempts';
import { fixedClock } from '../server/core/clock';
import {
  POSTS,
  attemptKey,
  dayKey,
  leaderboardKey,
  puzzleKey,
  stateKey,
  stateValue,
  statsKey,
} from '../server/core/keys';
import { routeToMoves } from '../shared/canonical';
import { encodeMaze } from '../shared/codec/maze';
import { encodeMoves } from '../shared/codec/moves';
import { GRID_SIDE } from '../shared/constants';
import { cutoffMs, MS_PER_DAY } from '../shared/date';
import { serpentine } from '../shared/generator';
import type { Move } from '../shared/maze';
import { solve } from '../shared/solver';
import { day } from './maze-fixtures';

const test = createDevvitTest();
const DAY = day('2026-11-16');
const POST_ID = 't3_post';
const DAY_START = cutoffMs(DAY) - MS_PER_DAY;

function service() {
  return createAttempts({ redis, username: 'testuser', followup: () => {} });
}

function seedMaze() {
  const maze = serpentine(GRID_SIDE, 0, GRID_SIDE * GRID_SIDE - 1);
  const encoded = encodeMaze(maze);
  if (!encoded.ok) throw new Error('fixture maze does not encode');
  const solved = solve(maze);
  if (solved.kind !== 'solved') throw new Error('fixture maze is unsolvable');
  return {
    maze,
    encoded: encoded.value,
    par: solved.par,
    budget: solved.par + 2,
    pathMoves: routeToMoves(maze.side, solved.path),
  };
}

async function seedDay() {
  const fx = seedMaze();
  await redis.hSet(POSTS, { [POST_ID]: DAY });
  await redis.hSet(dayKey(DAY), {
    active: '0',
    dayNumber: '1',
    'maze:0': fx.encoded,
    'par:0': String(fx.par),
    'budget:0': String(fx.budget),
  });
  await redis.set(stateKey(DAY), stateValue('live', 0));
  return fx;
}

async function addSolver(
  userId: string,
  username: string,
  cost: number,
  msAfterStart: number
) {
  const pk = puzzleKey(DAY, 0);
  await redis.zAdd(leaderboardKey(pk), {
    member: userId,
    score: cost * 1e8 + msAfterStart,
  });
  await redis.hSet(attemptKey(pk, userId), {
    status: 'f',
    moves: '',
    username,
    cost: String(cost),
    outcome: 'S',
    completedAt: String(DAY_START + msAfterStart),
  });
}

describe('leaderboard loading', () => {
  test('an empty board has no entries, total zero and no player row', async () => {
    await seedDay();
    expect(await service().loadLeaderboard('t2_u', POST_ID)).toEqual({
      status: 'ok',
      entries: [],
      total: 0,
      you: null,
      distribution: {
        buckets: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        outOfMoves: 0,
        finishers: 0,
      },
    });
  });

  test('orders by cost and then by earlier finish time', async () => {
    await seedDay();
    await addSolver('t2_late_cheap', 'latecheap', 10, 50_000);
    await addSolver('t2_early_cheap', 'earlycheap', 10, 10_000);
    await addSolver('t2_costly', 'costly', 11, 1_000);

    const result = await service().loadLeaderboard('t2_costly', POST_ID);
    expect(result.status).toBe('ok');
    if (result.status !== 'ok') throw new Error('leaderboard rejected');
    expect(result.entries).toEqual([
      { rank: 1, username: 'earlycheap', cost: 10 },
      { rank: 2, username: 'latecheap', cost: 10 },
      { rank: 3, username: 'costly', cost: 11 },
    ]);
    expect(result.you).toEqual({ rank: 3, cost: 11, beat: 0 });
  });

  test('reports a player outside the top ten and counts every solver', async () => {
    await seedDay();
    for (let index = 0; index < 11; index++) {
      await addSolver(
        `t2_u${index}`,
        `user${index}`,
        10 + index,
        1_000 + index
      );
    }

    const signedIn = await service().loadLeaderboard('t2_u10', POST_ID);
    expect(signedIn.status).toBe('ok');
    if (signedIn.status !== 'ok') throw new Error('leaderboard rejected');
    expect(signedIn.entries).toHaveLength(10);
    expect(signedIn.total).toBe(11);
    expect(signedIn.you).toEqual({ rank: 11, cost: 20, beat: 0 });

    const signedOut = await service().loadLeaderboard(undefined, POST_ID);
    expect(signedOut.status).toBe('ok');
    if (signedOut.status !== 'ok') throw new Error('leaderboard rejected');
    expect(signedOut.entries).toHaveLength(10);
    expect(signedOut.total).toBe(11);
    expect(signedOut.you).toBeNull();
  });

  test('out-of-moves finishers are absent', async () => {
    const fx = await seedDay();
    const first = fx.pathMoves[0];
    if (first === undefined) throw new Error('empty fixture path');
    const opposite = ((first + 2) % 4) as Move;
    const moves = encodeMoves([
      first,
      opposite,
      first,
      opposite,
      ...fx.pathMoves.slice(0, -2),
    ]);
    const finish = await service().finishAttempt(
      't2_oom',
      POST_ID,
      { variant: 0, moves },
      fixedClock(DAY_START + 60_000)
    );
    expect(finish.status).toBe('ok');

    expect(await service().loadLeaderboard('t2_oom', POST_ID)).toEqual({
      status: 'ok',
      entries: [],
      total: 0,
      you: null,
      distribution: {
        buckets: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        outOfMoves: 1,
        finishers: 1,
      },
    });
  });



  test('reads missing distribution buckets as zero and keeps capped and out-of-moves counts', async () => {
    await seedDay();
    await redis.hSet(statsKey(puzzleKey(DAY, 0)), {
      field: '7',
      solved: '3',
      b0: '2',
      b10: '1',
      oom: '4',
    });

    const result = await service().loadLeaderboard(undefined, POST_ID);
    expect(result.status).toBe('ok');
    if (result.status !== 'ok') throw new Error('leaderboard rejected');
    expect(result.distribution).toEqual({
      buckets: [2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      outOfMoves: 4,
      finishers: 7,
    });
  });

  test.each([
    { rank: 1, total: 1, beat: null },
    { rank: 1, total: 5, beat: 100 },
    { rank: 5, total: 5, beat: 0 },
    { rank: 3, total: 5, beat: 50 },
  ])('beat for rank $rank of $total is $beat', async ({ rank, total, beat }) => {
    await seedDay();
    for (let index = 0; index < total; index++) {
      await addSolver(`t2_b${index}`, `beat${index}`, 10 + index, 1_000);
    }

    const result = await service().loadLeaderboard(`t2_b${rank - 1}`, POST_ID);
    expect(result.status).toBe('ok');
    if (result.status !== 'ok') throw new Error('leaderboard rejected');
    expect(result.you).toEqual({ rank, cost: 10 + rank - 1, beat });
  });

  test('an unmapped post is unavailable', async () => {
    expect(await service().loadLeaderboard('t2_u', 't3_missing')).toEqual({
      status: 'maze_unavailable',
    });
  });
});
