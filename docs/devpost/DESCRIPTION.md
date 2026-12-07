# Erosion Maze

**Tagline:** A daily Reddit maze where every solver's footsteps wear down walls and let untouched corners overgrow into tomorrow's board.

## Inspiration

Desire paths—the dirt shortcuts pedestrians carve across park grass—turn individual movement into shared architecture. Most daily puzzles reset into amnesia at midnight: yesterday's players vanish without a trace. Erosion Maze asks what happens when a subreddit shares one living 11×11 maze for a full week, so the routes people actually choose today literally reshape the map everyone wakes up to tomorrow.

## What it does

- **One shared maze every day:** Every Monday at 00:01 UTC, a scheduled Devvit job seeds a fresh 11×11 maze on the subreddit. Players tap straight into the Interactive Post, see yesterday's worn heatmap right on the inline feed card, and navigate from the start ring to the exit square within a move budget.
- **Tactile routing with terrain stakes:** Open and worn tiles cost 1 move; overgrown green hedges cost 2 moves; walls block for free. Players can move with arrow keys, WASD, clicking adjacent tiles, swiping, or the touch D-pad, leaving a live trail across the parchment grid as they try to hit or beat par.
- **Collective overnight erosion:** Every finished daily run adds its visited tiles to the subreddit's heatmap in Redis. At UTC midnight, the deterministic erosion engine wears down the busiest corridors, knocks down up to 6 interior walls separating heavily trafficked paths (opening shortcuts the crowd earned together), and lets up to 8 untouched tiles overgrow into 2-cost hedges.
- **Reddit-native daily loop:** Finishing reveals your rank, percentile ("You beat X% of solvers"), a cost distribution chart against par, streak progress with one forgiven miss per rolling week (unlocking Wanderer, Pathfinder, and Cartographer flair tiers), an opt-in community join button, and a spoiler-free `>!🟩⬜!<` grid ready to paste into the thread.
- **Instant erosion preview in Practice:** Archived posts link directly to today's live maze, past leaderboards, or an instant practice maze where finishing lets you click **See how this run changes the next maze** and immediately watch walls fall and hedges sprout.

## How we built it

- **Deterministic shared core (`src/shared/`):** Pure TypeScript with zero DOM, clock, or randomness dependencies—seeded PRNG, maze generator, Dijkstra/Bellman-Ford par solver, BigInt-exact erosion rules, compact custom codecs that fit the entire maze + heatmap + community route inside Devvit's 2 KB `postData` payload, and spoiler-free block-band sharing.
- **Devvit Web + Express + Redis (`src/server/`):** Server-side move replay verifies every submission before updating scores, streaks, or the overnight heatmap. Scheduled cron jobs publish each day's evolved post automatically (`00:01 UTC` plus an hourly `:17` catch-up with idempotent post-intent guards), and moderator menu actions support posting on demand or spinning up practice posts.
- **Fast inline + expanded client (`src/client/`):** The inline post card (`launch.html`) is pure vanilla TypeScript and SVG—no framework overhead—so the subreddit feed renders yesterday's heatmap instantaneously under a strict 50 KB gzipped budget. Tapping Play opens the React expanded view (`game.html`) with lazy-loaded leaderboards under a 150 KB initial budget, supporting light/dark themes, keyboard navigation, touch swipes, and `prefers-reduced-motion`.

## Challenges we ran into

- **Keeping evolved mazes fair and fun all week:** Letting players knock down walls could trivially collapse a maze into an open field by Thursday, while overgrowth could wall off the exit. Capping wall removals at 6 per night, capping new hedges at 8, tightening the move-budget slack day by day from Monday to Sunday, and running the par solver after every evolution guarantees every day stays tight and solvable.
- **Compact zero-fetch feed previews:** Packing an 11×11 maze, wall bitmasks, cell terrain states, an 8-level community heatmap, and a community route polyline into Devvit's 2,048-byte `postData` limit required bespoke base-alphabet codecs—meaning signed-out visitors and fast scrollers see the evolved board immediately without waiting on an API round-trip.
- **Rock-solid progress persistence inside Reddit webviews:** Players switch tabs or lose signal mid-run. The client checkpoints progress every 5 moves and on `visibilitychange` with `keepalive`, retries gracefully without losing local moves, and reconciles cleanly if UTC midnight closes the board mid-attempt.

## Accomplishments that we're proud of

- **A genuinely living subreddit artifact:** Watching two different routes merge into Day 8's live post—where overlapping corridors wore bright amber, a shared wall fell overnight, and eight neglected squares grew into green hedges—makes the community's collective footprint immediately visible the moment you open the feed.
- **Speed and craft under tight budgets:** The framework-free feed card stays well under 50 KB gzipped, every color token meets WCAG 4.5:1 contrast in both light and dark modes, and 240+ unit and fast-check property tests verify determinism, solver optimality, codec bounds, and Redis finish atomicity.

## What's next for Erosion Maze

- **Weekly timelapse replay:** Play a 5-second Monday-to-Sunday animation on Sunday's finale post showing how the subreddit carved shortcuts across the week.
- **Trailblazer badges:** Surface the server's already-computed `trailblazer` flag on the result card when a player discovers a route no one else in the subreddit has walked yet.
- **Seasonal biome palettes:** Rotate visual themes and erosion rulesets (e.g., tidal sandbars or winter frost) each month while keeping the clean one-minute daily loop.

## Built with

`devvit` `devvit-web` `typescript` `react` `express` `redis` `vite` `svg` `vitest` `fast-check`

## Links

- **Play today's maze:** https://www.reddit.com/r/erosion_maze_dev/comments/1ydwaqt/day_8_1_wall_fell_8_paths_grew_over/
- **Demo subreddit:** https://www.reddit.com/r/erosion_maze_dev/
- **Devvit app listing:** https://developers.reddit.com/apps/erosion-maze
- **Live Reddit video:** https://youtu.be/Y9MznSSOiYk
- **Practice rollover walkthrough:** https://youtu.be/PjQ8wTulXtw
- **Repository:** https://github.com/himanshu748/erosion-maze
- **Devpost:** https://devpost.com/software/erosion-maze
