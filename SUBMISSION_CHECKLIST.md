# Submission checklist: Erosion Maze, Game of the Day Hackathon

Deadline: **8 Dec 2026, 9:00 pm EST** per Devpost. Category: **Best Daily Game**.
Do **not** publish the app. Submission is the listing URL, a demo post and the README. The agent never runs `npm run launch` or `devvit publish` (Req 30.3).

## Submission record

Submitted to Reddit's Game of the Day hackathon on Devpost on 2026-11-30: https://devpost.com/software/erosion-maze . The demo subreddit https://www.reddit.com/r/erosion_maze_dev is public. The test post given to judges is https://www.reddit.com/r/erosion_maze_dev/comments/1y8tfaz/day_2_a_fresh_maze_for_a_new_week/ . The Devpost entry did not opt into the special prizes. The app is a private upload and is not published for review.

The link above is the historical submission record. The current ranked demo is linked from [README.md](README.md).

## Native verification

- [x] Owner approved `PLAN.md` and the four requirement deviations (2026-11-19)
- [x] CLI logged in as u/jhahimanshu653; template project created (tasks 1.1, 1.2)
- [x] App name chosen and set in `devvit.json` and `package.json`: `erosion-maze`
- [x] `npm test` and `npm run build` pass from `erosion-maze/` (233 tests passed on 2026-12-02; type check, CommonJS server check and bundle budgets included)
- [ ] Owner approved every shipped string: `src/shared/strings.ts`, Hook templates, textFallback and Share_Comment templates (Q10, Req 26.4, task 20)
- [ ] Private upload with `npm run deploy` and a full native Reddit playtest on the private playtest subreddit.

  2026-11-30 native Reddit playtest on r/erosion_maze_dev, app v0.0.4, owner account: the scheduler created the Day 1 post at 19:17 UTC on 2026-11-29 through the hourly catch-up and the Day 2 post at 00:02 UTC on 2026-11-30 through the daily job. Day 1 showed "This day is closed for scoring" after the UTC rollover with an empty leaderboard. On Day 2 a 32-move route at par 32 saved a score. The result card showed streak 1 day, rank 1 of 1 and the distribution with 1 player at par. "Post my result as a comment" posted one comment as the player with the spoiler grid. Join returned the error state because Reddit blocks in-app subscribe for unapproved apps. Posts: https://www.reddit.com/r/erosion_maze_dev/comments/1y8mw1o/ and https://www.reddit.com/r/erosion_maze_dev/comments/1y8tfaz/ . Only one account played, so multi-player ranking and next-day erosion from several players are not yet observed. The run was driven by scripted button clicks in the real webview.

  Still pending:
  - [ ] Verify the rollover recovery and **Play today's maze** action in the current build.
  - [ ] Verify that **Copy result** works on native Reddit or exposes selectable text when clipboard access is unavailable. The current build does not post comments.
  - [ ] First finish is the Scored_Attempt and a second scored write is rejected or treated as already finished
  - [x] Live rollover from two owner-test routes is documented in [PROOF.md](PROOF.md); this does not establish organic multiplayer usage.
  - [ ] Monday is a fresh Seed_Day
  - [ ] Leaderboard rows show rank, username and cost; the player's own rank line appears when present
  - [ ] Distribution rows show par, over-par and out-of-moves counts, with the player's bucket highlighted
  - [ ] Percentile copy appears for a signed-in solver
  - [ ] Join button subscribes the player and then shows Joined.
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

- Results_Thread creation and stickying; the game copies results rather than posting them.
- Regenerate and Skip moderator actions
- Leaderboard snoovatars
- Streak_Flair toggling
- Community_Route drawing on the Launch_Screen
- Journeys reporting

## Submission fields

- **App listing URL:** `https://developers.reddit.com/apps/erosion-maze` (resolves only after the first upload)
- **Demo post:** https://www.reddit.com/r/erosion_maze_dev/comments/1y8tfaz/day_2_a_fresh_maze_for_a_new_week/
- **Category:** Best Daily Game
- **Video:** upload per shotlist
- **App status:** private upload, never published for review
