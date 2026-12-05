# Judge proof

A Reddit maze where completed routes shape tomorrow’s board.

[Open the submitted Reddit post](https://www.reddit.com/r/erosion_maze_dev/comments/1y8tfaz/).

| Claim | Evidence | How to verify |
| --- | --- | --- |
| Devpost showed this entry submitted to Reddit’s Game of the Day Hackathon. | [Devpost screenshot](docs/evidence/devpost-submitted-2026-12-02.png) | The December 2, 2026 capture shows the project title and “Submitted to” event. |
| The submitted post opens an unscored practice maze. | [Open evidence](https://devpost.com/software/erosion-maze) | Confirmed the Devpost submission and opened the practice maze in signed-in Chrome at 390px on Dec 2. |

**Limits.** The local [58.5-second demo](https://youtu.be/PjQ8wTulXtw) illustrates rollover. Live Day 5 verified next-day erosion from two identical owner routes; because those routes were identical, merging different players' routes remains unverified.

## Owner test accounts

On December 2, 2026, both `u/jhahimanshu653` ([main profile](docs/evidence/owner-primary-390.png)) and `u/Sad-Magazine9819` ([second profile](docs/evidence/owner-secondary-390.png)) opened the submitted Reddit post in separate signed-in Chrome profiles at 390px. The second account moved one step in practice. The app explicitly says practice does not submit a score or change the shared maze, so this verifies access to practice, not shared erosion.

On December 2, 2026 UTC, `u/jhahimanshu653` and `u/Sad-Magazine9819` each finished [live Day 4](https://www.reddit.com/r/erosion_maze_dev/comments/1yajftl/) from separate signed-in Chrome profiles at 390px. The [live leaderboard](docs/evidence/live-day-4-both-390.png) names both accounts at cost 27 (par 27). These are two real owner test entries, not independent players. The inputs were scripted from the visible board: both followed the same 26 moves through the same 27 cells, including start and exit. The move sequence was `UUURRUULUULUUURRRRRRRRDRUR`. The game confirmed both routes were saved for tomorrow’s maze; this verifies overlapping inputs, not that the next maze actually changed.

On December 3, 2026 UTC, both owner profiles opened [live Day 5](https://www.reddit.com/r/erosion_maze_dev/comments/1ybfe0e/) at 390px without starting another scored run. The post was titled “Day 5 · 1 wall fell overnight”. The [main profile](docs/evidence/live-day-5-erosion-primary-390.png) and [second profile](docs/evidence/live-day-5-erosion-secondary-390.png) both showed the shared orange worn route on the launch screen. The observed post data carried Day 4’s final heat into Day 5: all 27 nonzero heat cells were exactly the 27 unique cells in the shared route and no others. Comparing the encoded Day 4 and Day 5 mazes showed exactly one wall difference: the interior vertical wall between top-row cells 8 and 9 was present on Day 4 and absent on Day 5, while all 27 shared-route cells became worn. This verifies next-day erosion from the two overlapping owner routes; because both routes were identical, it does not verify merging of different players’ routes.

On December 5, 2026 UTC, `u/Sad-Magazine9819` finished live Day 7 at cost 24 against par 24. The real server returned `trailblazer: true` and streak 1; the restored Reddit receipt showed “Score saved”, rank 1 of 1, the leaderboard and the distribution. The [20-second Reddit capture](https://youtu.be/Y9MznSSOiYk) shows that live receipt. The route was a valid scripted input submitted through the real webview API, so it is server evidence rather than human performance evidence. Later on December 5, 2026 UTC, `u/jhahimanshu653` finished the same live Day 7 board at cost 25 against par 24 with the different valid route `AAAYAUMwQVVV`. The real server returned solved, `trailblazer: true`, streak current 1, and the leaderboard showed `Sad-Magazine9819` rank 1 at cost 24 and `jhahimanshu653` rank 2 at cost 25, with two finishers and two occupied distribution buckets. The second route diverges from the first near the upper-left corridor but still overlaps most of it; both were valid scripted inputs through the live webview API. This verifies server-accepted different owner routes and new-path detection on the same live board, not yet next-day merging: Day 8 rollover evidence remains unverified until the next UTC day.
