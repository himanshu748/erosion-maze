// Every player-facing string lives here. PLACEHOLDER wording: the owner must write or
// approve each entry before release (Q10, Req 26.4).
import type { Outcome } from './engine';

export const STRINGS = {
  gameName: 'Erosion Maze',
  play: 'Play',
  comingSoon: 'The maze is not built yet.',
  practice: {
    title: 'Practice maze',
    note: 'This local practice run does not submit a score or change the shared maze.',
    directions: 'Use the direction buttons or arrow keys to reach the exit.',
    board: 'Maze board',
    moves: ['Up', 'Right', 'Down', 'Left'],
    cost: (cost: number, budget: number) => `Cost: ${cost} of ${budget}`,
    costOf: (cost: number, budget: number) => `${cost} of ${budget}`,
    solved: 'You reached the exit.',
    exhausted: 'You are out of moves.',
    result: (cost: number, par: number) => `Your cost: ${cost}. Par: ${par}.`,
    nextBoard: 'See how this run changes the next maze',
    erosion: (worn: number, walls: number, hedges: number) =>
      `Next maze: ${worn} worn path cells, ${walls} walls removed, ${hedges} new hedges.`,
    reset: 'Restart practice',
    postError: 'Could not open the practice post. Check the playtest logs.',
  },
  daily: {
    number: (day: number) => `Day ${String(day)}`,
    loading: 'Loading today’s maze…',
    unavailable: 'This daily maze could not be loaded.',
    priorTrails: 'Maze board with yesterday’s paths',
    finalTrails: 'Maze board with this day’s paths',
    closed: 'This day is closed for scoring.',
    skipped: 'This day was skipped.',
    hookWorn: 'Yesterday’s routes wore these paths.',
    hookFresh: 'A fresh maze for a new week.',
    chipPar: (par: number) => `Par ${String(par)}`,
    chipBudget: (budget: number) => `Budget ${String(budget)}`,
    legendWorn: 'worn',
    legendOvergrown: 'overgrown',
    signedOut: 'You can play locally. Sign in to save a score.',
    saving: 'Saving your run…',
    saved: 'Score saved.',
    retry: 'Retry',
    saveError: 'The run could not be saved. Your moves are still here.',
    refresh: 'Reload saved run',
    stale: 'The saved run changed. Reload it before continuing.',
    leaderboard: {
      title: 'Lowest costs today',
      empty: 'Be the first today.',
      unavailable: 'Leaderboard unavailable.',
      archiveTitle: 'Past maze results',
      archiveEmpty: 'No scores were recorded for this maze.',
      archiveUnavailable: 'Results for this past maze are no longer available.',
      you: (rank: number, total: number) => `Your rank: ${rank} of ${total}`,
      cost: (cost: number) => `cost ${cost}`,
      distributionTitle: 'How everyone did',
      par: 'par',
      over: (n: number, capped: boolean) => (capped ? `+${n}+` : `+${n}`),
      outOfMoves: 'out of moves',
      players: (n: number) => (n === 1 ? '1 player' : `${n} players`),
      beat: (pct: number) => `You beat ${pct}% of solvers`,
    },
    streak: {
      current: (days: number) => `Streak: ${days} ${days === 1 ? 'day' : 'days'}`,
      best: (days: number) => `Best: ${days}`,
      line: (current: number, best: number) =>
        best > current
          ? `${STRINGS.daily.streak.current(current)} · ${STRINGS.daily.streak.best(best)}`
          : STRINGS.daily.streak.current(current),
    },
    join: {
      button: 'Join the community for tomorrow’s maze',
      done: 'Joined.',
      error: 'Joining from here is unavailable right now.',
      open: 'Open the community to join',
    },
    tomorrow: 'Your route is now part of tomorrow’s maze.',
    trailblazer: 'Trailblazer: you were the first to walk this exact route today.',
    preview: {
      show: 'Preview how your route shifts tomorrow',
      hide: 'Hide the preview',
      label: 'Preview, not tomorrow’s real board',
      note: 'Built from your route alone. Tomorrow’s real maze uses every player’s route, so it will differ.',
      board: 'Preview of the maze after your route alone',
      summary: (worn: number, walls: number, hedges: number) =>
        `With only your route: ${worn} cells worn, ${walls} ${walls === 1 ? 'wall' : 'walls'} down, ${hedges} new ${hedges === 1 ? 'hedge' : 'hedges'}.`,
      fresh: 'Tomorrow is Monday, when a fresh maze starts, so this week’s trails reset.',
    },
    share: {
      button: 'Post my result as a comment',
      done: 'Result posted.',
      error: 'Could not post the comment.',
    },
  },
  mod: {
    postNowSuccess: 'Today’s maze is posted.',
    postNowError: 'Could not post today’s maze. Check the logs.',
  },
  shareHeader: (
    dayNumber: number,
    outcome: Outcome,
    cost: number,
    par: number
  ): string =>
    `Erosion Maze Day ${String(dayNumber)} \u00B7 ${
      outcome === 'solved' ? 'solved' : 'out of moves'
    } \u00B7 cost ${String(cost)} (par ${String(par)})`,
  shareStreak: (streak: number): string => `Streak: ${String(streak)}`,
} as const;
