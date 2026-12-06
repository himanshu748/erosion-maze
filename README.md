# Erosion Maze

A Reddit maze where completed routes shape tomorrow’s board.
[Open the current judge post](https://www.reddit.com/r/erosion_maze_dev/comments/1ydwaqt/day_8_1_wall_fell_8_paths_grew_over/).
[Judge proof and limits](PROOF.md).

A grid maze for Reddit Interactive Posts. Today's finished solves change tomorrow's maze. In the standalone practice build, one route generates a preview of those changes.

## Status

The playable build includes the daily scheduler, ranked play, shared rollover, a player leaderboard with cost distribution and percentile context, streak and join controls on the result card, result comments and a moderator post-now action. These have passed local tests. The owner approved the player-facing copy in the reviewed build on November 28, 2026.

### Submission status

Erosion Maze was submitted to Reddit's Game of the Day hackathon on Devpost on 2026-11-30: https://devpost.com/software/erosion-maze . The demo subreddit https://www.reddit.com/r/erosion_maze_dev is public. The current test post given to judges is https://www.reddit.com/r/erosion_maze_dev/comments/1ydwaqt/day_8_1_wall_fell_8_paths_grew_over/ . The Devpost entry did not opt into the special prizes. The app is a private upload and is not published for review.

Latest live evidence: Day 8 rolled over from two different accepted owner-test routes. The Day 7 final heat and Day 8 initial heat matched exactly across 27 cells: 23 overlapping high-intensity cells and four lower-intensity divergence cells, and all 27 became worn on the new board. The input sequences were scripted through the real webview API, so this verifies server behavior rather than independent human play or human performance. Exact evidence and caveats are in [PROOF.md](PROOF.md).

### 2026-11-30 native Reddit playtest on r/erosion_maze_dev, app v0.0.4, owner account

The scheduler created the Day 1 post at 19:17 UTC on 2026-11-29 through the hourly catch-up and the Day 2 post at 00:02 UTC on 2026-11-30 through the daily job. Day 1 showed "This day is closed for scoring" after the UTC rollover with an empty leaderboard. On Day 2 a 32-move route at par 32 saved a score. The result card showed streak 1 day, rank 1 of 1 and the distribution with 1 player at par. "Post my result as a comment" posted one comment as the player with the spoiler grid. Join returned the error state because Reddit blocks in-app subscribe for unapproved apps.

Posts: https://www.reddit.com/r/erosion_maze_dev/comments/1y8mw1o/ and https://www.reddit.com/r/erosion_maze_dev/comments/1y8tfaz/

At that time, only one account had played. Multi-player ranking and next-day erosion from several players were not yet observed in that check. The run was driven by scripted button clicks in the real webview.

[Live Reddit evidence](https://youtu.be/Y9MznSSOiYk) · [Screenshot of the local erosion preview](docs/local-erosion.png) · [Devpost submission](https://devpost.com/software/erosion-maze)

## How to play

Open the [current judge post](https://www.reddit.com/r/erosion_maze_dev/comments/1ydwaqt/day_8_1_wall_fell_8_paths_grew_over/) and choose **Play today's maze** for the current ranked run, **View results** for the archive, or **Open practice maze** to play without saving a score. If no ranked maze is live, **Browse daily mazes** opens the [subreddit feed](https://www.reddit.com/r/erosion_maze_dev/new/). See the [Devvit app listing](https://developers.reddit.com/apps/erosion-maze) or use the local practice build below.

Move the token from the ring to the square with the direction buttons or arrow keys. Normal and worn cells cost one move, hedges cost two, and a wall costs nothing. After you reach the exit, choose **See how this run changes the next maze**. The same erosion engine planned for the daily game turns your route into a one-player snapshot. You can play the next maze or restart.

To try the practice build without signing in, run `npm ci`, `npm run build`, and `python3 -m http.server 4173 --directory dist/client`. Open [the practice screen](http://localhost:4173/game.html). The preview stores no scores and makes no requests to Reddit.

## What we verified

In a phone-width browser, the splash opened an 11×11 board. A wall cost nothing, spending all 55 moves away from the exit produced the loss card, and restarting restored the initial board. A 34-move route reached the exit at par. The practice rollover preview showed 35 worn cells, six removed walls and eight new hedges from that route. Desktop keyboard play produced the same result. The local seed changed on reopening in a new UTC week. The in-week preview is triggered by the player after solving.

With local test data, the daily splash rendered earlier trails without a request. A signed-out phone browser solved from the post data. A desktop browser retried a failed score save, restored the confirmed result after reload and accepted keyboard input during a delayed progress save.

## Owner playtest

Use Node 24.18 or newer. From the app root, run these commands in your own terminal. Replace `your-test-subreddit` with the name of a test subreddit you moderate, without `r/`.

```sh
npm ci
npx devvit login
npx devvit whoami
npm run dev -- your-test-subreddit
```

Open the playtest subreddit from the CLI, use its moderator menu to choose **Open practice maze**, and tap **Play** on the new post. The menu creates a practice post when a moderator explicitly asks for one. The UI runs locally in that post. The menu handler has passed local Devvit mock tests; a signed-in Reddit session still needs to verify it. See [Devvit’s playtest guide](https://developers.reddit.com/docs/guides/tools/playtest) and the [hackathon judge-access rules](https://redditgameofday2026.devpost.com/rules).

For the ranked check, use the moderator menu action **Post today’s maze now** or look for the scheduled daily post after 00:01 UTC or the hourly catch-up at minute 17. Tap **Play**, make a move, reopen the post to check that progress resumes and finish the maze. The result card shows the streak, join control, leaderboard, cost distribution, percentile context and tomorrow hook, and can post the result as a comment. After the next UTC rollover, check that yesterday’s post is closed for scoring and today’s puzzle loads. Local tests use mock Reddit calls with the Devvit Redis test client. An ambiguous Reddit post response pauses further attempts for that day to avoid posting twice.

## Development

Requires Node.js 24.18 or later (`export PATH="$HOME/.nvm/versions/node/v24.22.1/bin:$PATH"`).

- `npm run dev`: Devvit playtest (needs `devvit login`, run by the owner).
- `npm test`: Vitest in run mode; no login, no network.
- `npm run build`: strict type check, Vite build, CommonJS server check and bundle budgets.
- `npm run deploy`: **private** upload only (`devvit upload`).

Never run `npm run launch` or `devvit publish`; the `launch` script does not exist on purpose.

## Structure

- `src/shared/`: pure TypeScript (no Devvit, DOM, clock, randomness, locale, network or storage): the seeded Maze_Generator, Solver, Erosion_Engine, Game_Engine, codecs, Streak_Calculator, Share_Formatter, Hook templates and the postData wire format.
- `src/server/`: Express server, Redis data model, ranked attempt, streak, leaderboard and share modules, UTC scheduler and moderator practice-post and post-now actions.
- `src/client/`: the inline launcher and expanded practice and daily screens.
- `PLAN.md`: the reviewed plan; `../.kiro/specs/daily-erosion-maze/` holds requirements.md, design.md and tasks.md.

## Bundle budgets (build-enforced)

- Launch_Screen entry: at most INLINE_BUNDLE_MAX gzipped, framework-free.
- Play_Screen entry initial load: at most GAME_BUNDLE_MAX gzipped.

The budgets live in `src/shared/constants.ts` and are measured by `tools/check-bundle.mjs` on every build (1 KB = 1,024 bytes, gzip level 6 per file).
