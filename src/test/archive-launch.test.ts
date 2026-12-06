// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { encodeHeatmap } from '../shared/codec/heatmap';
import { encodeMaze } from '../shared/codec/maze';
import { buildPostData } from '../shared/postdata';
import { STRINGS } from '../shared/strings';
import { gen } from './maze-fixtures';

const devvit = vi.hoisted(() => ({
  context: { subredditName: 'erosion_maze_dev', postId: 't3_old', postData: {} as unknown },
  navigateTo: vi.fn(),
  requestExpandedMode: vi.fn(),
}));
vi.mock('@devvit/web/client', () => devvit);

afterEach(() => {
  devvit.context.subredditName = 'erosion_maze_dev';
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  vi.resetModules();
  globalThis.document.body.replaceChildren();
});

async function render(final: boolean, lookup: () => Promise<Response>, status: 'live' | 'closed' = 'closed') {
  const day = status === 'live' ? new Date().toISOString().slice(0, 10) : '2026-11-30';
  const { maze, par } = gen(day, 0);
  const encoded = encodeMaze(maze);
  const levels = new Uint8Array(maze.side ** 2);
  const prior = encodeHeatmap({ side: maze.side, levels });
  levels[maze.start] = 2;
  const heat = encodeHeatmap({ side: maze.side, levels });
  if (!encoded.ok || !prior.ok || !heat.ok) throw new Error('Invalid maze fixture');
  devvit.context.postData = buildPostData({
    day, dayNumber: 2, seed: true, status, active: 0,
    builds: new Map([[0, { maze: encoded.value, par, budget: par + 10 }]]),
    community: null, prevHeat: prior.value, finalHeat: final ? heat.value : null,
  });
  vi.stubGlobal('AbortSignal', class {});
  vi.stubGlobal('fetch', lookup);
  globalThis.document.body.innerHTML = '<main id="root"></main>';
  await import('../client/launch');
}

function button(name: string): HTMLButtonElement {
  const match = [...globalThis.document.querySelectorAll('button')].find(el => el.textContent === name);
  if (!match) throw new Error(`Missing button: ${name}`);
  return match;
}

test('a closed launch on older webviews links to today, practice and archived results, with the final heatmap', async () => {
  await render(true, async () => Response.json({ postId: 't3_today' }));
  await vi.waitFor(() => button("Play today's maze").click());
  expect(devvit.navigateTo).toHaveBeenCalledWith('https://www.reddit.com/r/erosion_maze_dev/comments/today/');
  button('Open practice maze').click();
  expect(devvit.requestExpandedMode).toHaveBeenLastCalledWith(expect.anything(), 'practice');
  button('View results').click();
  expect(devvit.requestExpandedMode).toHaveBeenLastCalledWith(expect.anything(), 'game');
  expect(globalThis.document.querySelector('svg[aria-label="Maze board with this day’s paths"] .heat')).not.toBeNull();
});

test('a closed launch outside the demo community links to its own live maze', async () => {
  devvit.context.subredditName = 'other';
  await render(false, async () => Response.json({ postId: 't3_today' }));
  await vi.waitFor(() => button("Play today's maze").click());
  expect(devvit.navigateTo).toHaveBeenCalledWith('https://www.reddit.com/r/other/comments/today/');
});

test('a closed launch without final heat keeps the fallback and results when lookup throws', async () => {
  await render(false, () => { throw new Error('Unavailable'); });
  button('Browse daily mazes').click();
  expect(devvit.navigateTo).toHaveBeenCalledWith('https://www.reddit.com/r/erosion_maze_dev/new/');
  expect(button('View results')).toBeDefined();
  expect(globalThis.document.querySelector('svg.preview')).toBeNull();
});

test('today’s play action is above the preview and opens the daily game', async () => {
  const lookup = vi.fn();
  await render(false, lookup, 'live');
  const play = button(STRINGS.play);
  expect(play.nextElementSibling?.querySelector('svg.preview')).not.toBeNull();
  play.click();
  expect(devvit.requestExpandedMode).toHaveBeenCalledWith(expect.anything(), 'game');
  expect(lookup).not.toHaveBeenCalled();
});
