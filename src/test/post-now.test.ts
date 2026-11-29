import type { Request, Response } from 'express';
import { reddit } from '@devvit/web/server';
import { createDevvitTest } from '@devvit/test/server/vitest';
import { afterEach, expect, vi } from 'vitest';
import { internal } from '../server/routes/internal';
import { STRINGS } from '../shared/strings';

const test = createDevvitTest();
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function request(method: 'POST', url: string) {
  return new Promise<{ status: number; body: unknown }>((resolve, reject) => {
    const req = { method, url, originalUrl: url, query: {} } as Request;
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
    internal(req, res, (error?: unknown) => {
      reject(error ?? new Error('Request fell through the internal router'));
    });
  });
}

test('post-now creates the daily post and returns the success toast', async () => {
  vi.useFakeTimers();
  vi.setSystemTime(Date.UTC(2026, 10, 16, 12));
  const post = { id: 't3_postnow' } as unknown as Awaited<
    ReturnType<typeof reddit.submitCustomPost>
  >;
  const submit = vi.spyOn(reddit, 'submitCustomPost').mockResolvedValue(post);

  expect(await request('POST', '/menu/post-now')).toEqual({
    status: 200,
    body: { showToast: STRINGS.mod.postNowSuccess },
  });
  expect(submit).toHaveBeenCalledTimes(1);
});
