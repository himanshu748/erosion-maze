# Erosion Maze

A daily Reddit maze where every player's finished route physically reshapes tomorrow's board.

[Play today's maze on Reddit](https://www.reddit.com/r/erosion_maze_dev/comments/1ydwaqt/day_8_1_wall_fell_8_paths_grew_over/) ·
[Demo subreddit](https://www.reddit.com/r/erosion_maze_dev/) ·
[Live Reddit capture](https://youtu.be/Y9MznSSOiYk) ·
[Devpost](https://devpost.com/software/erosion-maze) ·
[Devvit app listing](https://developers.reddit.com/apps/erosion-maze)

<img src="docs/devpost/thumbnail.png" width="640" alt="Erosion Maze daily board showing worn community paths, overgrown hedges, and an active player trail toward the exit">

## How a round plays

1. **Open today's post** on [r/erosion_maze_dev](https://www.reddit.com/r/erosion_maze_dev/comments/1ydwaqt/day_8_1_wall_fell_8_paths_grew_over/) and tap **Play** (or **Open practice maze** from any archived day to preview rollover immediately).
2. **Navigate from the ring to the square** using arrow keys, WASD, clicking adjacent tiles, swiping, or the on-screen D-pad. Open and worn cells cost **1 move**, overgrown hedges cost **2 moves**, and bumping a wall costs nothing.
3. **Beat par within the move budget.** Every verified daily finish is recorded into the community heatmap, unlocks your rank and cost distribution, builds your daily streak, and gives you a spoiler-free result grid to copy and share in the thread.
4. **Come back at UTC midnight.** Heavily walked paths wear down and knock out up to six interior walls between busy corridors, while ignored corners grow over into costly hedges. Every Monday starts a fresh seed maze, and Tuesday through Sunday evolve organically from how the subreddit actually walked it.

## Try it locally

Requires Node.js 24.18 or later.

```sh
npm ci
npm run build
python3 -m http.server 4173 --directory dist/client
```

Open `http://localhost:4173/practice.html` to solve a maze and click **See how this run changes the next maze** to watch the erosion engine rewrite the board in real time.

## Under the hood

- **Architecture:** `src/shared/` is pure, zero-dependency TypeScript containing the deterministic seeded maze generator, shortest-path solver, erosion engine, move/maze/heatmap codecs, streak calculator, and spoiler-free share formatter. `src/server/` runs an Express + Devvit Redis backend with UTC daily and hourly catch-up schedulers (`00:01 UTC` and minute `:17`), moderator menu actions (**Post today's maze now**, **Open practice maze**), and server-side move replay validation. `src/client/` delivers a lightweight framework-free inline launch preview (`launch.html`) and a React expanded play view (`game.html`).
- **Bundle budgets:** Enforced on every build via `tools/check-bundle.mjs` (`INLINE_BUNDLE_MAX` 50 KB gz for the inline feed card, `GAME_BUNDLE_MAX` 150 KB gz for initial expanded load, with the leaderboard lazy-loaded).
- **Commands:** `npm test` runs the Vitest unit and property-based suite (no login or network); `npm run lint` runs ESLint; `npm run build` runs TypeScript, Vite, CommonJS server validation, and bundle budgets; `npm run dev -- <your-test-subreddit>` runs local Devvit playtest.
- **Verification & links:** Exact live Reddit logs, rollover proofs, and caveats live in [PROOF.md](PROOF.md) (see also [local erosion screenshot](docs/local-erosion.png), [58.5s practice walkthrough](https://youtu.be/PjQ8wTulXtw), [subreddit feed](https://www.reddit.com/r/erosion_maze_dev/new/), [Devvit playtest guide](https://developers.reddit.com/docs/guides/tools/playtest), and [hackathon rules](https://redditgameofday2026.devpost.com/rules)).

## License

MIT © Himanshu Kumar ([LICENSE](LICENSE)). The project started from the Reddit Devvit template; that template's BSD-3-Clause notice is kept in [LICENSE-devvit-template.md](LICENSE-devvit-template.md).
