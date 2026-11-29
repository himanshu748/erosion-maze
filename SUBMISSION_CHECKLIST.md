# Submission checklist: Erosion Maze, Game of the Day Hackathon

Deadline: **[OWNER INPUT NEEDED]** (unverified; other plans in this workspace say 8 Dec 2026, 6:00 PM PT). Category: **[OWNER INPUT NEEDED]** (Q5).
Do **not** publish the app. Submission is the listing URL, a demo post and the README. The agent never runs `npm run launch` or `devvit publish` (Req 30.3).

## Before submitting

- [x] Owner approved `PLAN.md` and the four requirement deviations (2026-11-19)
- [x] CLI logged in as u/jhahimanshu653; template project created (tasks 1.1, 1.2)
- [x] App name chosen and set in `devvit.json` and `package.json`: `erosion-maze`
- [ ] `npm test` and `npm run build` pass from `erosion-maze/` (type check, CommonJS server check and bundle budgets included)
- [ ] Owner approved every shipped string: `src/shared/strings.ts`, Hook templates, textFallback and Share_Comment templates (Q10, Req 26.4, task 20)
- [ ] Private upload with `npm run deploy` and a full native Reddit playtest on the private playtest subreddit. Native Reddit playtest is still pending:
  - [ ] Daily_Post created by the scheduler or the **Post today’s maze now** moderator action, with the correct "Day N · Hook" title and Launch_Screen
  - [ ] First finish is the Scored_Attempt and a second scored write is rejected or treated as already finished
  - [ ] After rollover the next Evolved_Day shows the frozen Heatmap, worn cells, fallen walls and hedges consistent with the previous day's play
  - [ ] Monday is a fresh Seed_Day
  - [ ] Leaderboard rows show rank, username and cost; the player's own rank line appears when present
  - [ ] Distribution rows show par, over-par and out-of-moves counts, with the player's bucket highlighted
  - [ ] Percentile copy appears for a signed-in solver
  - [ ] Join button subscribes the player and then shows Joined.
  - [ ] Streak increments after a finish
  - [ ] Share_Comment posts on the Daily_Post as the player; record which account authored it
  - [ ] Trailblazer credit awarded to the first finisher of a Canonical_Route
  - [ ] Logged-out play works end to end
  - [ ] **Open practice maze** and **Post today’s maze now** moderator actions work
  - [ ] First Move accepted within 3 seconds of tapping Play (Req 18.4); record the measured time
  - [ ] No error-level console output during a normal session (Req 26.8)
- [ ] Public test subreddit (fewer than 200 members) with the app installed and at least two consecutive real days played
- [ ] Demo video (under 60 s) recorded per `VIDEO_SHOTLIST.md`
- [ ] `README.md` in this folder present and accurate
- [ ] `DEVPOST_STORY.md` copied into the Devpost write-up, brackets filled honestly, unshipped claims removed

## Not built in the current build

- Results_Thread creation, stickying and sharing under that thread
- Regenerate and Skip moderator actions
- Leaderboard snoovatars
- Streak_Flair toggling
- Community_Route drawing on the Launch_Screen
- Journeys reporting

## Submission fields

- **App listing URL:** `https://developers.reddit.com/apps/erosion-maze` (resolves only after the first upload)
- **Demo post:** permalink of a maze post in the public test subreddit
- **Category:** [OWNER INPUT NEEDED]
- **Video:** upload per shotlist
- **App status:** private (uploaded, never published)
