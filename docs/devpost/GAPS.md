# Erosion Maze — First-30-Seconds UX & Polish Audit

Audit of what a first-time player or reviewer hits in the first 30 seconds of opening Erosion Maze, grounded in the built client (`src/client/launch.ts`, `src/client/game.tsx`, `src/client/game.css`).

## Fixed on this branch (`hark/devpost-polish`)

1. **No visible walked trail on the active board (`src/client/game.tsx`, `src/client/game.css`)**
   - *Before:* `Board` rendered walls, terrain fills, start ring, exit square, and current token, but never drew `attempt.route`. Players couldn't see where they had already stepped, weakening both spatial orientation and the core "your footsteps shape tomorrow's maze" metaphor.
   - *Fix:* Added a rounded `<polyline className="trail">` driven by `attempt.route` in `Board`, styled with existing `var(--heat)` token.

2. **Missing terrain cost legend on the Play screen (`src/client/game.tsx`, `src/client/game.css`)**
   - *Before:* Only the inline launch card had a `worn` / `overgrown` legend; once inside the game, green hedge cells silently subtracted 2 moves instead of 1, and the vertical par tick on the cost bar had no label.
   - *Fix:* Added a compact `<TerrainLegend par={par} />` pill strip (`Open / worn: 1 · Hedge: 2 · Par N`) right beneath the cost bar on both daily and practice boards.

3. **Desktop click-to-step and WASD keys missing (`src/client/game.tsx`)**
   - *Before:* Clicking an adjacent tile on the SVG board did nothing (only drag-swipes registered), and only Arrow keys moved the token.
   - *Fix:* Added adjacent-cell click/tap stepping on `Board` (falling back when pointer movement is below swipe threshold) and mapped `W/A/S/D` alongside Arrow keys.

4. **Zero visual feedback on blocked wall moves (`src/client/game.tsx`, `src/client/game.css`)**
   - *Before:* Pressing into a wall or exceeding budget produced no visual cue.
   - *Fix:* Added a short 170ms `.player.bumped` pulse animation (disabled under `prefers-reduced-motion`).

5. **Desktop 1280×800 vertical overflow, leftover disabled D-pad on results, and heavy `Report an issue` box (`src/client/game.tsx`, `src/client/game.css`)**
   - *Before:* The 480px square board pushed the D-pad below the fold at 1280×800; after solving, a giant disabled D-pad stayed below the leaderboard; `Report an issue` rendered as a full bordered button box; clicking `Copy result` gave no `"Result copied"` confirmation.
   - *Fix:* Constrained `.board` height to `min(30rem, 48vh)`, switched the solved daily screen to a balanced two-column desktop split (`>= 840px`), hid the D-pad once the attempt ends, styled `Report an issue` as a clean `.link-button`, and added `"Result copied"` state to `ShareControl`.

## Remaining gaps (not shipped here)

1. **Top remaining gap — Next-day erosion isn't immediately visible inside a live daily post after solving:** After finishing today's daily maze, the result card tells the player *"Your route is now part of tomorrow's maze"*, which is accurate for the server rollover at UTC midnight, but a first-time reviewer on a live daily post has to wait until tomorrow (or switch to Practice mode) to actually watch walls fall and hedges grow. Adding an optional, clearly labeled *"Preview how your route shifts tomorrow"* toggle directly on the daily result card (using the already-bundled pure `evolve()` engine against today's maze + player's route, without mutating server state) would deliver the aha moment inside the first 30 seconds.
2. **Server `trailblazer` flag is computed and stored but never shown in the UI:** `FinishResult.trailblazer` (`src/shared/api.ts:45`) already tells the client when the player discovered a brand-new canonical route nobody else walked today, yet `DailyGame` ignores it. Surfacing a small *"Trailblazer — first to walk this route!"* badge on the result card would add a memorable Reddit-native discovery moment.
3. **Inline post card (`launch.ts`) doesn't show the daily hook headline (e.g., *"1 wall fell, 8 paths grew over"*) inside the card itself:** That headline appears in the Reddit post title, while the card body repeats a generic `"Yesterday's routes wore these paths."` Carrying the exact wall/hedge delta into `postData` (or deriving it from `heat` vs `maze`) would make the feed card punchier.
4. **No single-step undo or restart preview warning before committing a wrong turn:** In ranked play, every step is permanent (by design for competitive fairness), which can surprise a player who accidentally taps the wrong direction on turn 1. A subtle one-line rule hint or highlight on valid adjacent moves would reduce accidental mis-clicks without weakening ranked integrity.
