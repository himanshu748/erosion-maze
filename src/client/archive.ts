import { context, navigateTo } from '@devvit/web/client';

export const practiceLabel = 'Open practice maze';

export function addTodayMazeButton(container: HTMLElement): (() => void) | undefined {
  const subreddit = context?.subredditName;
  if (!subreddit || !/^[a-z0-9_]+$/i.test(subreddit)) return;
  const feed = `https://www.reddit.com/r/${subreddit}/new/`;
  let target = feed;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'primary';
  button.textContent = 'Browse daily mazes';
  button.addEventListener('click', () => navigateTo(target));
  container.prepend(button);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  async function loadToday() {
    try {
      const response = await fetch('/api/today', { signal: controller.signal });
      if (!response.ok) return;
      const { postId } = await response.json();
      if (controller.signal.aborted || typeof postId !== 'string' || !/^t3_[a-z0-9]+$/i.test(postId) || postId === context?.postId) return;
      target = `https://www.reddit.com/r/${subreddit}/comments/${postId.slice(3)}/`;
      button.textContent = "Play today's maze";
    } catch {
      // The subreddit feed remains available.
    } finally {
      clearTimeout(timeout);
    }
  }
  void loadToday();
  return () => {
    clearTimeout(timeout);
    controller.abort();
    button.remove();
  };
}
