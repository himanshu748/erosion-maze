import { context, navigateTo } from '@devvit/web/client';
import { StrictMode, Suspense, lazy, useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { archiveDailyRun, isDailyPost, rankedSaveRequest, restoreDailyRun, restoreSignedOutDaily, shouldSaveProgress, type DailyRun, type RankedRequestKind } from '../shared/daily-run';
import type { FinishResponse, JoinResponse, ProgressResponse, ShareResponse, StateResponse } from '../shared/api';
import { moveBudget } from '../shared/budget';
import { addDays, mondayOf, puzzleDayFromMs, weekday, type PuzzleDay } from '../shared/date';
import { encodeMoves } from '../shared/codec/moves';
import { applyMove, initAttempt, visitedSet, type AttemptState } from '../shared/engine';
import { evolve, type EvolveReport } from '../shared/erosion';
import { previewTomorrow } from '../shared/preview';
import { generateDetailed } from '../shared/generator';
import { DOWN, LEFT, NORMAL, RIGHT, UP, WORN, hasWall, type Move } from '../shared/maze';
import { solve } from '../shared/solver';
import { joinStateAfterAttempt, type JoinControlState } from '../shared/join';
import { STRINGS } from '../shared/strings';
import { swipeDirection } from '../shared/swipe';
import { addTodayMazeButton, practiceLabel } from './archive';

const Leaderboard = lazy(() => import('./leaderboard'));

const keyMove: Readonly<Record<string, Move>> = {
  ArrowUp: UP,
  ArrowRight: RIGHT,
  ArrowDown: DOWN,
  ArrowLeft: LEFT,
  w: UP,
  W: UP,
  d: RIGHT,
  D: RIGHT,
  s: DOWN,
  S: DOWN,
  a: LEFT,
  A: LEFT,
};

type Practice = { readonly day: PuzzleDay; readonly initial: AttemptState; readonly par: number };
type RolloverPreview = { readonly changes: EvolveReport; readonly par: number };

function preparePractice(): Practice | null {
  const day = mondayOf(puzzleDayFromMs(Date.now()));
  const generated = generateDetailed(day, 0);
  if (!generated.ok) return null;
  const { maze, par } = generated.value;
  return { day, initial: initAttempt(maze, moveBudget(par, weekday(day))), par };
}

function Board({
  attempt,
  bumped,
  onMove,
}: {
  readonly attempt: AttemptState;
  readonly bumped: boolean;
  readonly onMove: (direction: Move) => void;
}) {
  const { maze, cell, route } = attempt;
  const row = (index: number) => Math.floor(index / maze.side);
  const col = (index: number) => index % maze.side;
  const pointerStart = useRef<{ readonly x: number; readonly y: number } | null>(null);
  const trailPoints =
    route.length > 1
      ? route.map((index) => `${col(index) + 0.5},${row(index) + 0.5}`).join(' ')
      : null;

  function stepTowardClick(svg: SVGSVGElement, clientX: number, clientY: number) {
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const style = getComputedStyle(svg);
    const padLeft = parseFloat(style.paddingLeft) || 0;
    const padTop = parseFloat(style.paddingTop) || 0;
    const padRight = parseFloat(style.paddingRight) || 0;
    const padBottom = parseFloat(style.paddingBottom) || 0;
    const innerWidth = rect.width - padLeft - padRight;
    const innerHeight = rect.height - padTop - padBottom;
    if (innerWidth <= 0 || innerHeight <= 0) return;
    const targetCol = Math.floor(((clientX - rect.left - padLeft) / innerWidth) * maze.side);
    const targetRow = Math.floor(((clientY - rect.top - padTop) / innerHeight) * maze.side);
    if (targetCol < 0 || targetCol >= maze.side || targetRow < 0 || targetRow >= maze.side) return;
    const dc = targetCol - col(cell);
    const dr = targetRow - row(cell);
    if (Math.abs(dc) + Math.abs(dr) !== 1) return;
    if (dr === -1) onMove(UP);
    else if (dc === 1) onMove(RIGHT);
    else if (dr === 1) onMove(DOWN);
    else if (dc === -1) onMove(LEFT);
  }

  return (
    <svg
      className="board"
      viewBox={`0 0 ${maze.side} ${maze.side}`}
      role="img"
      aria-label={STRINGS.practice.board}
      onPointerDown={(event) => {
        pointerStart.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerUp={(event) => {
        const start = pointerStart.current;
        pointerStart.current = null;
        if (!start) return;
        const direction = swipeDirection(event.clientX - start.x, event.clientY - start.y);
        if (direction !== null) {
          onMove(direction);
          return;
        }
        stepTowardClick(event.currentTarget, event.clientX, event.clientY);
      }}
      onPointerCancel={() => {
        pointerStart.current = null;
      }}
    >
      {Array.from(maze.states, (state, index) => {
        const x = col(index);
        const y = row(index);
        return (
          <g key={index}>
            {state !== NORMAL && <rect x={x} y={y} width="1" height="1" className={state === WORN ? 'worn' : 'hedge'} />}
            {hasWall(maze, index, UP) && <path d={`M${x} ${y}h1`} />}
            {hasWall(maze, index, LEFT) && <path d={`M${x} ${y}v1`} />}
          </g>
        );
      })}
      <path d={`M${maze.side} 0v${maze.side}H0`} />
      {trailPoints && <polyline points={trailPoints} className="trail" />}
      <circle cx={col(maze.start) + 0.5} cy={row(maze.start) + 0.5} r="0.35" className="start" />
      <rect x={col(maze.exit) + 0.22} y={row(maze.exit) + 0.22} width="0.56" height="0.56" rx="0.1" className={attempt.outcome === 'solved' ? 'exit solved' : 'exit'} />
      <circle cx={col(cell) + 0.5} cy={row(cell) + 0.5} r="0.25" className={bumped ? 'player bumped' : 'player'} />
    </svg>
  );
}

function TerrainLegend({ par }: { readonly par: number }) {
  return (
    <div className="terrain-legend" aria-label="Terrain movement costs">
      <span><i className="swatch-open" aria-hidden="true" />Open / worn: 1</span>
      <span><i className="swatch-hedge" aria-hidden="true" />Hedge: 2</span>
      <span>Par {par}</span>
    </div>
  );
}

const DPAD: readonly (readonly [Move, string, string])[] = [
  [UP, 'up', '↑'],
  [LEFT, 'left', '←'],
  [RIGHT, 'right', '→'],
  [DOWN, 'down', '↓'],
];

function DPad({ disabled, move }: { readonly disabled: boolean; readonly move: (direction: Move) => void }) {
  return (
    <div className="dpad" aria-label={STRINGS.practice.directions}>
      {DPAD.map(([direction, position, glyph]) => (
        <button
          key={direction}
          className={`dpad-${position}`}
          type="button"
          disabled={disabled}
          aria-label={STRINGS.practice.moves[direction]}
          onClick={() => move(direction)}
        >
          <span aria-hidden="true">{glyph}</span>
        </button>
      ))}
    </div>
  );
}

function CostBar({ cost, budget, par }: { readonly cost: number; readonly budget: number; readonly par: number }) {
  const ratio = Math.min(cost / budget, 1);
  const danger = ratio >= 0.9;
  return (
    <div className="cost-row" role="status">
      <span className={danger ? 'cost-track danger' : 'cost-track'} aria-hidden="true">
        <span className="cost-fill" style={{ width: `${ratio * 100}%` }} />
        <span className="cost-par" style={{ left: `${Math.min(par / budget, 1) * 100}%` }} />
      </span>
      <span>{STRINGS.practice.costOf(cost, budget)}</span>
    </div>
  );
}

function GameHeader({ title }: { readonly title: string }) {
  return (
    <header className="app-header">
      <p className="eyebrow">{STRINGS.gameName}</p>
      <h1>{title}</h1>
    </header>
  );
}

function useMazeKeyboard(playing: boolean, move: (direction: Move) => void) {
  const playArea = useRef<HTMLElement>(null);

  useEffect(() => {
    if (document.activeElement === document.body) {
      playArea.current?.focus({ preventScroll: true, focusVisible: false });
    }
  }, []);

  const onKeyDown = useCallback((event: KeyboardEvent | ReactKeyboardEvent<HTMLElement>) => {
    const area = playArea.current;
    if (area && document.activeElement === area && !area.matches(':focus-visible')) {
      area.blur();
      area.focus({ preventScroll: true, focusVisible: true });
    }
    if (!playing || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!Object.hasOwn(keyMove, event.key)) return;
    const direction = keyMove[event.key];
    if (direction === undefined) return;
    event.preventDefault();
    move(direction);
  }, [move, playing]);

  useEffect(() => {
    if (!playing) return;
    function onPageKeyDown(event: KeyboardEvent) {
      const target = event.target;
      if (target === document.body || target === document.documentElement || target === document) {
        onKeyDown(event);
      }
    }
    document.addEventListener('keydown', onPageKeyDown);
    return () => document.removeEventListener('keydown', onPageKeyDown);
  }, [onKeyDown, playing]);

  return { playArea, onKeyDown };
}

function useWallBump() {
  const [bumped, setBumped] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const trigger = useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current);
    setBumped(false);
    requestAnimationFrame(() => {
      setBumped(true);
      timer.current = setTimeout(() => {
        setBumped(false);
        timer.current = null;
      }, 170);
    });
  }, []);
  useEffect(() => () => {
    if (timer.current !== null) clearTimeout(timer.current);
  }, []);
  return { bumped, trigger };
}

function PracticeGame() {
  const [practice] = useState(preparePractice);
  const [attempt, setAttempt] = useState(practice?.initial ?? null);
  const [preview, setPreview] = useState<RolloverPreview | null>(null);
  const { bumped, trigger: bump } = useWallBump();
  const copy = STRINGS.practice;
  const move = useCallback((direction: Move) => {
    setAttempt((previous) => {
      if (!previous) return previous;
      const next = applyMove(previous, direction);
      if (next.result === 'blocked-wall' || next.result === 'blocked-budget') bump();
      return next.state;
    });
  }, [bump]);
  const { playArea, onKeyDown } = useMazeKeyboard(attempt?.outcome === null, move);

  function showErosion() {
    if (!practice || attempt?.outcome !== 'solved' || preview) return;
    const day = addDays(practice.day, 1);
    const snapshot = Array<number>(attempt.maze.states.length).fill(0);
    for (const cell of visitedSet(attempt.route)) snapshot[cell] = 1;
    const next = evolve(attempt.maze, snapshot, day, 0);
    if (!next.ok) return;
    const { maze, report: changes } = next.value;
    const route = solve(maze);
    if (route.kind !== 'solved') return;
    setAttempt(initAttempt(maze, moveBudget(route.par, weekday(day))));
    setPreview({ changes, par: route.par });
    playArea.current?.focus({ preventScroll: true, focusVisible: false });
  }

  function reset() {
    setAttempt(practice?.initial ?? null);
    setPreview(null);
  }

  const par = preview?.par ?? practice?.par ?? 0;

  return (
    <main ref={playArea} aria-label={copy.title} tabIndex={0} onKeyDown={onKeyDown}>
      <GameHeader title={copy.title} />
      <p className="subtitle">{copy.note}</p>
      {attempt && practice ? (
        <>
          <p className="instructions">
            {preview ? copy.erosion(preview.changes.worn.length, preview.changes.wallsRemoved.length, preview.changes.newlyOvergrown.length) : copy.directions}
          </p>
          <Board attempt={attempt} bumped={bumped} onMove={move} />
          <CostBar cost={attempt.cost} budget={attempt.budget} par={par} />
          <TerrainLegend par={par} />
          {attempt.outcome !== null && (
            <section className="result-card" aria-labelledby="practice-result">
              <h3 id="practice-result">{attempt.outcome === 'solved' ? copy.solved : copy.exhausted}</h3>
              <p>{copy.result(attempt.cost, par)}</p>
              {attempt.outcome === 'solved' && !preview && <button className="primary" type="button" onClick={showErosion}>{copy.nextBoard}</button>}
            </section>
          )}
          {attempt.outcome === null && <DPad disabled={false} move={move} />}
          <div className="controls">
            <button type="button" onClick={reset}>{copy.reset}</button>
          </div>
        </>
      ) : <p>{STRINGS.comingSoon}</p>}
    </main>
  );
}

type DailyStatus = 'loading' | 'ready' | 'saving' | 'retry' | 'reload';

function ShareControl() {
  const [pending, setPending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(false);
  const [text, setText] = useState('');

  async function copyResult() {
    setError(false);
    if (text) {
      await navigator.clipboard?.writeText(text).catch(() => undefined);
      setCopied(true);
      return;
    }
    setPending(true);
    try {
      const response = await fetch('/api/share', { method: 'POST' });
      if (!response.ok) throw new Error('Share request failed');
      const result = (await response.json()) as ShareResponse;
      if (result.status !== 'ok') throw new Error('Share request failed');
      setText(result.text);
      await navigator.clipboard?.writeText(result.text).catch(() => undefined);
      setCopied(true);
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="share-control">
      <button type="button" className="primary" disabled={pending} onClick={() => void copyResult()}>
        {copied ? 'Result copied' : 'Copy result'}
      </button>
      {text && <textarea readOnly value={text} rows={6} aria-label="Shareable result text" />}
      {error && <p role="alert">Could not prepare the result. Try again.</p>}
    </div>
  );
}

function JoinControl({ joined, subreddit }: { readonly joined: boolean; readonly subreddit: string | null }) {
  const [state, setState] = useState<JoinControlState>(joined ? 'done' : 'ready');
  const copy = STRINGS.daily.join;
  const community = subreddit ?? context.subredditName ?? null;

  async function join() {
    setState('posting');
    try {
      const response = await fetch('/api/join', { method: 'POST' });
      if (!response.ok) throw new Error('Join request failed');
      const result = (await response.json()) as JoinResponse;
      setState(joinStateAfterAttempt(result.status === 'ok'));
    } catch {
      setState(joinStateAfterAttempt(false));
    }
  }

  return (
    <div className="join-control">
      {state === 'done' && <p>{copy.done}</p>}
      {(state === 'ready' || state === 'posting') && (
        <button type="button" disabled={state === 'posting'} onClick={() => void join()}>
          {copy.button}
        </button>
      )}
      {state === 'fallback' && (
        <>
          <p role="alert">{copy.error}</p>
          {community && (
            <button type="button" onClick={() => navigateTo(`https://www.reddit.com/r/${community}/`)}>
              {copy.open}
            </button>
          )}
        </>
      )}
    </div>
  );
}

function ArchiveActions({ onPractice }: { readonly onPractice: () => void }) {
  const today = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const container = today.current;
    if (container) return addTodayMazeButton(container);
  }, []);
  return <div className="archive-actions">
    <div ref={today} />
    <button type="button" onClick={onPractice}>{practiceLabel}</button>
  </div>;
}

function TomorrowPreview({ attempt, day }: { readonly attempt: AttemptState; readonly day: PuzzleDay }) {
  const [open, setOpen] = useState(false);
  const copy = STRINGS.daily.preview;
  const result = open ? previewTomorrow(attempt, day) : null;
  return (
    <div className="tomorrow-preview">
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {open ? copy.hide : copy.show}
      </button>
      {open && result?.kind === 'fresh' && <p>{copy.fresh}</p>}
      {open && result?.kind === 'evolved' && (
        <div className="preview-panel" aria-label={copy.board}>
          <p className="preview-badge">{copy.label}</p>
          <div className="preview-board" inert>
            <Board attempt={initAttempt(result.maze, attempt.budget)} bumped={false} onMove={() => undefined} />
          </div>
          <p>{copy.summary(result.report.worn.length, result.report.wallsRemoved.length, result.report.newlyOvergrown.length)}</p>
          <p className="preview-note">{copy.note}</p>
        </div>
      )}
    </div>
  );
}

function DailyGame({ onPractice }: { readonly onPractice: () => void }) {
  const [run, setRun] = useState<DailyRun | null>(null);
  const [status, setStatus] = useState<DailyStatus>('loading');
  const { bumped, trigger: bump } = useWallBump();
  const current = useRef<DailyRun | null>(null);
  const pending = useRef<{ readonly kind: RankedRequestKind } | null>(null);
  const flushOnHide = useRef(false);
  const needsAttention = useRef(false);
  const copy = STRINGS.daily;

  const replaceRun = useCallback((next: DailyRun | null) => {
    current.current = next;
    setRun(next);
  }, []);

  const load = useCallback(async (signal?: AbortSignal) => {
    if (pending.current) return;
    pending.current = { kind: 'load' };
    setStatus('loading');
    const fromPost = () => restoreSignedOutDaily(context?.postData, puzzleDayFromMs(Date.now()));
    try {
      let restored: DailyRun | null;
      if (context?.userId) {
        const response = await fetch('/api/state?first=1', { signal: signal ?? null });
        if (!response.ok) throw new Error('State request failed');
        restored = restoreDailyRun(await response.json() as StateResponse);
      } else {
        restored = fromPost();
      }
      if (signal?.aborted) return;
      if (!restored) throw new Error('State could not be restored');
      replaceRun(restored);
      needsAttention.current = false;
      setStatus('ready');
    } catch {
      if (!signal?.aborted) {
        const archived = fromPost();
        if (archived && archived.puzzle.dayStatus !== 'live') {
          replaceRun(archived);
          needsAttention.current = false;
          setStatus('ready');
        } else {
          needsAttention.current = true;
          setStatus('reload');
        }
      }
    } finally {
      pending.current = null;
    }
  }, [replaceRun]);

  useEffect(() => {
    const controller = new AbortController();
    // Let StrictMode discard its first test mount before sending a request.
    void Promise.resolve().then(() => {
      if (!controller.signal.aborted) void load(controller.signal);
    });
    return () => controller.abort();
  }, [load]);

  const sync = useCallback(async (onHide = false) => {
    const initial = current.current;
    if (!initial) return;
    let request = rankedSaveRequest(initial, pending.current?.kind);
    if (!request) {
      if (onHide && pending.current?.kind === 'progress') flushOnHide.current = true;
      return;
    }
    let snapshot: DailyRun = initial;
    const operation = { kind: request.kind };
    pending.current = operation;
    setStatus('saving');
    try {
      while (request) {
        const finished = request.kind === 'finish';
        flushOnHide.current = false;
        const response = await fetch(request.url, request.options);
        if (!response.ok) throw new Error('Save request failed');
        const result = await response.json() as FinishResponse | ProgressResponse;
        if (pending.current !== operation) return;
        if (result.status === 'day_closed') {
          replaceRun(archiveDailyRun(snapshot, result.attempt ?? { kind: 'none' }));
          needsAttention.current = false;
          setStatus('ready');
          return;
        }
        if (result.status === 'error' || result.status === 'rate_limited') {
          throw new Error('Save is temporarily unavailable');
        }
        if (result.status !== 'ok' ||
            (finished && (!('result' in result) || result.result.cost !== snapshot.attempt.cost ||
              result.result.outcome !== snapshot.attempt.outcome)) ||
            (!finished && (!('finished' in result) || result.finished !== null))) {
          needsAttention.current = true;
          setStatus('reload');
          return;
        }
        const latest = current.current ?? snapshot;
        const saved = snapshot.attempt.accepted.length;
        const accepted = latest.attempt.accepted.length;
        snapshot = {
          ...latest,
          puzzle: finished && 'result' in result
            ? {
                ...latest.puzzle,
                streak: result.result.streak,
                attempt: {
                  kind: 'finished',
                  moves: encodeMoves(snapshot.attempt.accepted),
                  cost: result.result.cost,
                  outcome: result.result.outcome,
                  trailblazer: result.result.trailblazer,
                  completedAt: result.result.completedAt,
                },
              }
            : latest.puzzle,
          savedMoves: saved,
          confirmed: finished,
        };
        replaceRun(snapshot);
        if (accepted <= saved ||
            (snapshot.attempt.outcome === null && !flushOnHide.current &&
              !shouldSaveProgress(saved, accepted))) break;
        request = rankedSaveRequest(snapshot);
      }
      needsAttention.current = false;
      setStatus('ready');
    } catch {
      if (pending.current === operation) {
        needsAttention.current = true;
        setStatus('retry');
      }
    } finally {
      if (pending.current === operation) {
        pending.current = null;
        flushOnHide.current = false;
      }
    }
  }, [replaceRun]);

  useEffect(() => {
    const saveOnHide = () => {
      if (document.visibilityState === 'hidden' && !needsAttention.current) void sync(true);
    };
    document.addEventListener('visibilitychange', saveOnHide);
    return () => document.removeEventListener('visibilitychange', saveOnHide);
  }, [sync]);

  const move = useCallback((direction: Move) => {
    const previous = current.current;
    if (!previous || needsAttention.current || previous.puzzle.dayStatus !== 'live') return;
    const next = applyMove(previous.attempt, direction);
    if (next.result !== 'accepted') {
      if (next.result === 'blocked-wall' || next.result === 'blocked-budget') bump();
      return;
    }
    replaceRun({ ...previous, attempt: next.state });
    if (next.state.outcome !== null || shouldSaveProgress(previous.savedMoves, next.state.accepted.length)) void sync();
  }, [bump, replaceRun, sync]);

  const playing = Boolean(run && (status === 'ready' || status === 'saving') &&
    run.puzzle.dayStatus === 'live' && run.attempt.outcome === null);
  const { playArea, onKeyDown } = useMazeKeyboard(playing, move);
  const showResult = Boolean(run && run.attempt.outcome !== null && (run.confirmed || !run.puzzle.loggedIn));

  return (
    <main ref={playArea} className={showResult ? 'with-result' : undefined} aria-label={STRINGS.gameName} tabIndex={0} onKeyDown={onKeyDown}>
      {run && (
        <>
          <GameHeader title={copy.number(run.puzzle.dayNumber)} />
          <p className="instructions">{run.puzzle.dayStatus === 'closed' ? copy.closed :
            run.puzzle.dayStatus === 'skipped' ? copy.skipped :
              run.attempt.outcome !== null ? copy.tomorrow :
                STRINGS.practice.directions}</p>
          {run.puzzle.dayStatus === 'live' && !run.puzzle.loggedIn && <p>{copy.signedOut}</p>}
          <div className={showResult ? 'daily-split' : undefined}>
            <div className="board-column">
              {run.puzzle.dayStatus === 'live' ? <>
                <Board attempt={run.attempt} bumped={bumped} onMove={move} />
                <CostBar cost={run.attempt.cost} budget={run.attempt.budget} par={run.puzzle.par} />
                <TerrainLegend par={run.puzzle.par} />
              </> : <ArchiveActions onPractice={onPractice} />}
              {run.puzzle.dayStatus === 'live' && run.attempt.outcome === null && <DPad disabled={!playing} move={move} />}
            </div>
            {showResult && (
              <section className="result-card" aria-labelledby="daily-result">
                <h3 id="daily-result">{run.attempt.outcome === 'solved' ? STRINGS.practice.solved : STRINGS.practice.exhausted}</h3>
                <p>{STRINGS.practice.result(run.attempt.cost, run.puzzle.par)}</p>
                {run.puzzle.streak && run.puzzle.streak.current > 0 && (
                  <p className="streak-line">
                    {copy.streak.line(run.puzzle.streak.current, run.puzzle.streak.best)}
                  </p>
                )}
                {run.confirmed && run.puzzle.attempt.kind === 'finished' && run.puzzle.attempt.trailblazer && (
                  <p className="trailblazer-badge">{copy.trailblazer}</p>
                )}
                {run.confirmed && run.puzzle.dayStatus === 'live' && <p className="tomorrow-line">{copy.tomorrow}</p>}
                {run.attempt.outcome === 'solved' && run.puzzle.dayStatus === 'live' && (
                  <TomorrowPreview attempt={run.attempt} day={run.puzzle.day} />
                )}
                {run.confirmed && <p>{copy.saved}</p>}
                {run.confirmed && <ShareControl />}
                {run.confirmed && run.puzzle.loggedIn && <JoinControl joined={run.puzzle.joined} subreddit={run.puzzle.subreddit} />}
                {run.confirmed && (
                  <Suspense fallback={null}>
                    <Leaderboard par={run.puzzle.par} archived={run.puzzle.dayStatus === 'closed'} />
                  </Suspense>
                )}
              </section>
            )}
          </div>
          {run.puzzle.dayStatus === 'closed' && !(run.confirmed && run.attempt.outcome !== null) && (
            <Suspense fallback={null}>
              <Leaderboard par={run.puzzle.par} archived />
            </Suspense>
          )}
        </>
      )}
      <p role="status" className="status-line">{status === 'loading' ? copy.loading : status === 'saving' ? copy.saving :
        status === 'retry' ? copy.saveError : status === 'reload' ? run ? copy.stale : copy.unavailable : null}</p>
      {status === 'retry' && <button type="button" onClick={() => void sync()}>{copy.retry}</button>}
      {status === 'reload' && <button type="button" onClick={() => void load()}>{run ? copy.refresh : copy.retry}</button>}
      <button type="button" className="link-button" onClick={() => navigateTo('https://www.reddit.com/message/compose/?to=r%2Ferosion_maze_dev')}>Report an issue</button>
    </main>
  );
}

export function App({ practiceEntry = false }: { readonly practiceEntry?: boolean }) {
  const [practice, setPractice] = useState(practiceEntry);
  return !practice && isDailyPost(context?.postData)
    ? <DailyGame onPractice={() => setPractice(true)} />
    : <PracticeGame />;
}

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App practiceEntry={root.hasAttribute('data-practice')} />
    </StrictMode>
  );
}
