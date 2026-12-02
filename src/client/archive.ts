import { context, navigateTo } from '@devvit/web/client';

export const practiceLabel = 'Open practice maze';

export function addTodayMazeButton(container: HTMLElement): (() => void) | undefined {
  if (context?.subredditName?.toLowerCase() !== 'erosion_maze_dev') return;
  const feed = 'https://www.reddit.com/r/erosion_maze_dev/new/';
  let target = feed;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'primary';
  button.textContent = 'Browse daily mazes';
  button.addEventListener('click', () => navigateTo(target));
  container.prepend(button);
  const controller = new AbortController();
  void fetch('/api/today', { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(3000)]) }).then(async response => {
    if (!response.ok) return;
    const { postId } = await response.json();
    if (typeof postId !== 'string' || !/^t3_[a-z0-9]+$/i.test(postId) || postId === context?.postId) return;
    target = `https://www.reddit.com/r/erosion_maze_dev/comments/${postId.slice(3)}/`;
    button.textContent = "Play today's maze";
  }).catch(() => {});
  return () => {
    controller.abort();
    button.remove();
  };
}
