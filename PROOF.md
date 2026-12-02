# Judge proof

A Reddit maze where completed routes shape tomorrow’s board.

[Open the submitted Reddit post](https://www.reddit.com/r/erosion_maze_dev/comments/1y8tfaz/).

| Claim | Evidence | How to verify |
| --- | --- | --- |
| Devpost showed this entry submitted to Reddit’s Game of the Day Hackathon. | [Devpost screenshot](docs/evidence/devpost-submitted-2026-12-02.png) | The December 2, 2026 capture shows the project title and “Submitted to” event. |
| The submitted post opens an unscored practice maze. | [Open evidence](https://devpost.com/software/erosion-maze) | Confirmed the Devpost submission and opened the practice maze in signed-in Chrome at 390px on Dec 2. |

**Limits.** The local [58.5-second demo](https://youtu.be/PjQ8wTulXtw) illustrates rollover. The live test below did not verify the next day’s board.

## Owner test accounts

On December 2, 2026, both `u/jhahimanshu653` ([main profile](docs/evidence/owner-primary-390.png)) and `u/Sad-Magazine9819` ([second profile](docs/evidence/owner-secondary-390.png)) opened the submitted Reddit post in separate signed-in Chrome profiles at 390px. The second account moved one step in practice. The app explicitly says practice does not submit a score or change the shared maze, so this verifies access to practice, not shared erosion.

On December 2, 2026 UTC, `u/jhahimanshu653` and `u/Sad-Magazine9819` each finished [live Day 4](https://www.reddit.com/r/erosion_maze_dev/comments/1yajftl/) from separate signed-in Chrome profiles at 390px. The [live leaderboard](docs/evidence/live-day-4-both-390.png) names both accounts at cost 27 (par 27). These are two real owner test entries, not independent players. The inputs were scripted from the visible board: both followed the same 26 moves through the same 27 cells, including start and exit. The move sequence was `UUURRUULUULUUURRRRRRRRDRUR`. The game confirmed both routes were saved for tomorrow’s maze; this verifies overlapping inputs, not that the next maze actually changed.
