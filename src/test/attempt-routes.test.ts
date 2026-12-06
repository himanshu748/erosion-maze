import type { Request, Response } from 'express';
import { beforeEach, expect, test, vi } from 'vitest';
import { api } from '../server/routes/api';

const mocked = vi.hoisted(() => ({
  identity: {
    postId: 't3_ranked' as string | undefined,
    userId: 't2_player' as string | undefined,
    subredditName: 'erosion_maze_dev',
  },
  loadState: vi.fn(),
  saveProgress: vi.fn(),
  finishAttempt: vi.fn(),
  joinCommunity: vi.fn(),
  loadLeaderboard: vi.fn(),
  shareResult: vi.fn(),
  todaysMazePost: vi.fn(),
}));

vi.mock('@devvit/web/server', () => ({ context: mocked.identity, redis: {} }));
vi.mock('../server/core/daily', () => ({ todaysMazePost: mocked.todaysMazePost }));
vi.mock('../server/core/attempts', () => ({
  loadState: mocked.loadState,
  saveProgress: mocked.saveProgress,
  finishAttempt: mocked.finishAttempt,
  joinCommunity: mocked.joinCommunity,
  loadLeaderboard: mocked.loadLeaderboard,
  shareResult: mocked.shareResult,
}));

function request(method: 'GET' | 'POST', url: string, body?: unknown) {
  return new Promise<{ status: number; body: unknown }>((resolve, reject) => {
    const query = Object.fromEntries(
      new URL(url, 'http://localhost').searchParams
    );
    const req = { method, url, originalUrl: url, query, body } as Request;
    let status = 200;
    const res = {
      status(value: number) {
        status = value;
        return this;
      },
      json(result: unknown) {
        resolve({ status, body: result });
        return this;
      },
    } as Response;
    api(req, res, (error?: unknown) => {
      reject(error ?? new Error('Request fell through the API router'));
    });
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  mocked.identity.postId = 't3_ranked';
  mocked.identity.userId = 't2_player';
  mocked.identity.subredditName = 'erosion_maze_dev';
});

test('today resolves without sign-in using the current installation’s Redis', async () => {
  mocked.identity.userId = undefined;
  mocked.todaysMazePost.mockResolvedValue('t3_today');
  expect(await request('GET', '/today')).toEqual({ status: 200, body: { postId: 't3_today' } });
  mocked.identity.subredditName = 'other';
  mocked.todaysMazePost.mockResolvedValue('t3_other');
  expect(await request('GET', '/today')).toEqual({ status: 200, body: { postId: 't3_other' } });
  expect(mocked.todaysMazePost).toHaveBeenCalledTimes(2);
});

test('state uses Devvit identity and honors the first-load query', async () => {
  mocked.loadState.mockResolvedValue({ status: 'maze_unavailable' });

  expect(
    await request('GET', '/state?first=1&postId=t3_other&userId=t2_other')
  ).toEqual({ status: 200, body: { status: 'maze_unavailable' } });
  expect(mocked.loadState).toHaveBeenCalledExactlyOnceWith(
    't2_player',
    't3_ranked',
    true
  );
});

test('state remains readable signed out and does not invent a missing post', async () => {
  mocked.identity.userId = undefined;
  mocked.loadState.mockResolvedValue({ status: 'maze_unavailable' });

  await request('GET', '/state');
  expect(mocked.loadState).toHaveBeenCalledExactlyOnceWith(
    undefined,
    't3_ranked',
    false
  );

  mocked.loadState.mockClear();
  mocked.identity.postId = undefined;
  expect(await request('GET', '/state?postId=t3_other')).toEqual({
    status: 200,
    body: { status: 'maze_unavailable' },
  });
  expect(mocked.loadState).not.toHaveBeenCalled();
});

test('progress forwards only the move sequence and variant under the Devvit identity', async () => {
  const saved = { status: 'ok', newClaim: true, finished: null };
  mocked.saveProgress.mockResolvedValue(saved);

  expect(
    await request('POST', '/progress', {
      variant: 0,
      moves: 'AAABA',
      userId: 't2_other',
      postId: 't3_other',
      cost: 0,
      outcome: 'solved',
    })
  ).toEqual({ status: 200, body: saved });
  expect(mocked.saveProgress).toHaveBeenCalledExactlyOnceWith(
    't2_player',
    't3_ranked',
    { variant: 0, moves: 'AAABA' }
  );
});

test('finish dispatches to server replay and returns its rejection at HTTP 200', async () => {
  const rejection = { status: 'unfinished' };
  const attempt = { variant: 1, moves: 'AAABA' };
  mocked.finishAttempt.mockResolvedValue(rejection);

  expect(await request('POST', '/finish', attempt)).toEqual({
    status: 200,
    body: rejection,
  });
  expect(mocked.finishAttempt).toHaveBeenCalledExactlyOnceWith(
    't2_player',
    't3_ranked',
    attempt
  );
});

test('mutations require a signed-in user and trusted post context', async () => {
  const attempt = { variant: 0, moves: 'AAABA', userId: 't2_spoof' };
  mocked.identity.userId = undefined;
  expect(await request('POST', '/finish', attempt)).toEqual({
    status: 200,
    body: { status: 'sign_in_required' },
  });
  expect(mocked.finishAttempt).not.toHaveBeenCalled();

  mocked.identity.userId = 't2_player';
  mocked.identity.postId = undefined;
  expect(await request('POST', '/progress?postId=t3_spoof', attempt)).toEqual({
    status: 200,
    body: { status: 'maze_unavailable' },
  });
  expect(mocked.saveProgress).not.toHaveBeenCalled();
});

test.each([
  { body: undefined },
  { body: null },
  { body: { variant: '0', moves: 'AAABA' } },
  { body: { variant: -1, moves: 'AAABA' } },
  { body: { variant: 0.5, moves: 'AAABA' } },
  { body: { variant: 0, moves: ['AAABA'] } },
])('progress rejects malformed body $body at HTTP 200', async ({ body }) => {
  expect(await request('POST', '/progress', body)).toEqual({
    status: 200,
    body: { status: 'invalid_moves' },
  });
  expect(mocked.saveProgress).not.toHaveBeenCalled();
});

test('leaderboard uses the trusted post context and allows a signed-out reader', async () => {
  const board = { status: 'ok', entries: [], total: 0, you: null };
  mocked.loadLeaderboard.mockResolvedValue(board);
  mocked.identity.userId = undefined;

  expect(await request('GET', '/leaderboard?postId=t3_spoof')).toEqual({
    status: 200,
    body: board,
  });
  expect(mocked.loadLeaderboard).toHaveBeenCalledExactlyOnceWith(
    undefined,
    't3_ranked'
  );

  mocked.loadLeaderboard.mockClear();
  mocked.identity.postId = undefined;
  expect(await request('GET', '/leaderboard')).toEqual({
    status: 200,
    body: { status: 'maze_unavailable' },
  });
  expect(mocked.loadLeaderboard).not.toHaveBeenCalled();
});

test('join requires sign-in and forwards only the trusted user', async () => {
  mocked.joinCommunity.mockResolvedValue({ status: 'ok' });
  expect(await request('POST', '/join', { userId: 't2_spoof' })).toEqual({
    status: 200,
    body: { status: 'ok' },
  });
  expect(mocked.joinCommunity).toHaveBeenCalledExactlyOnceWith('t2_player');

  mocked.joinCommunity.mockClear();
  mocked.identity.userId = undefined;
  expect(await request('POST', '/join')).toEqual({
    status: 200,
    body: { status: 'sign_in_required' },
  });
  expect(mocked.joinCommunity).not.toHaveBeenCalled();
});

test('share requires sign-in and forwards only the trusted identity', async () => {
  mocked.shareResult.mockResolvedValue({ status: 'ok', text: 'Result' });
  expect(
    await request('POST', '/share', { userId: 't2_spoof', postId: 't3_spoof' })
  ).toEqual({ status: 200, body: { status: 'ok', text: 'Result' } });
  expect(mocked.shareResult).toHaveBeenCalledExactlyOnceWith(
    't2_player',
    't3_ranked'
  );

  mocked.shareResult.mockClear();
  mocked.identity.userId = undefined;
  expect(await request('POST', '/share')).toEqual({
    status: 200,
    body: { status: 'sign_in_required' },
  });
  expect(mocked.shareResult).not.toHaveBeenCalled();

  mocked.identity.userId = 't2_player';
  mocked.identity.postId = undefined;
  expect(await request('POST', '/share')).toEqual({
    status: 200,
    body: { status: 'maze_unavailable' },
  });
  expect(mocked.shareResult).not.toHaveBeenCalled();
});

test('an unknown API route returns the typed fallback at HTTP 200', async () => {
  expect(await request('GET', '/unknown')).toEqual({
    status: 200,
    body: { status: 'error' },
  });
});
