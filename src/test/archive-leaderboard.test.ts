// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, test, vi } from 'vitest';
import Leaderboard from '../client/leaderboard';

afterEach(() => {
  vi.unstubAllGlobals();
  globalThis.document.body.replaceChildren();
});

test.each([
  ['maze_unavailable', 'Results for this past maze are no longer available.'],
  ['error', 'Leaderboard unavailable.'],
])('an archived leaderboard distinguishes %s from retained results', async (status, message) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', async () => Response.json({ status }));
  const node = globalThis.document.createElement('div');
  globalThis.document.body.append(node);
  const root = createRoot(node);
  try {
    await act(async () => root.render(createElement(Leaderboard, { par: 25, archived: true })));
    expect(node.querySelector('h4')?.textContent).toBe('Past maze results');
    expect(node.querySelector('p')?.textContent).toBe(message);
  } finally {
    await act(async () => root.unmount());
  }
});
