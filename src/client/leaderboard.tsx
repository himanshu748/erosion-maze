import { useEffect, useRef, useState } from 'react';
import type { LeaderboardResponse } from '../shared/api';
import { DIST_MAX } from '../shared/constants';
import { STRINGS } from '../shared/strings';

type BoardState =
  | { readonly kind: 'loading' }
  | { readonly kind: 'error' }
  | { readonly kind: 'maze-unavailable' }
  | {
      readonly kind: 'ok';
      readonly entries: readonly {
        readonly rank: number;
        readonly username: string;
        readonly cost: number;
      }[];
      readonly total: number;
      readonly you: {
        readonly rank: number;
        readonly cost: number;
        readonly beat: number | null;
      } | null;
      readonly distribution: {
        readonly buckets: readonly number[];
        readonly outOfMoves: number;
        readonly finishers: number;
      };
    };

function Distribution({
  distribution,
  par,
  playerCost,
}: {
  readonly distribution: Extract<BoardState, { readonly kind: 'ok' }>['distribution'];
  readonly par: number;
  readonly playerCost: number | null;
}) {
  const copy = STRINGS.daily.leaderboard;
  if (distribution.finishers === 0) return null;
  const ownBucket = playerCost === null
    ? null
    : Math.min(Math.max(playerCost - par, 0), DIST_MAX);
  const rows = [
    ...distribution.buckets.map((count, index) => ({
      key: `b${index}`,
      label: index === 0 ? copy.par : copy.over(index, index === DIST_MAX),
      count,
      bucket: index,
    })),
    { key: 'oom', label: copy.outOfMoves, count: distribution.outOfMoves, bucket: null },
  ];
  const max = Math.max(...rows.map((row) => row.count), 1);
  return (
    <section className="distribution" aria-labelledby="distribution-title">
      <h5 id="distribution-title">{copy.distributionTitle}</h5>
      <ul>
        {rows.map((row) => (
          <li key={row.key} className={row.bucket === ownBucket ? 'own' : undefined}>
            <span className="sr-only">{`${row.label}: ${copy.players(row.count)}`}</span>
            <span aria-hidden="true" className="distribution-label">{row.label}</span>
            <span aria-hidden="true" className="distribution-track">
              <span className="distribution-bar" style={{ width: `${(row.count / max) * 100}%` }} />
            </span>
            <span aria-hidden="true" className="distribution-count">{copy.players(row.count)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Leaderboard({ par, archived }: { readonly par: number; readonly archived: boolean }) {
  const [state, setState] = useState<BoardState>({ kind: 'loading' });
  const started = useRef(false);
  const copy = STRINGS.daily.leaderboard;

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void (async () => {
      try {
        const response = await fetch('/api/leaderboard');
        if (!response.ok) throw new Error('Leaderboard request failed');
        const result = (await response.json()) as LeaderboardResponse;
        if (result.status === 'maze_unavailable') {
          setState({ kind: 'maze-unavailable' });
          return;
        }
        if (result.status !== 'ok') throw new Error('Leaderboard unavailable');
        setState({
          kind: 'ok',
          entries: result.entries,
          total: result.total,
          you: result.you,
          distribution: result.distribution,
        });
      } catch {
        setState({ kind: 'error' });
      }
    })();
  }, []);

  return (
    <section className="leaderboard" aria-labelledby="leaderboard-title">
      <h4 id="leaderboard-title">{archived ? copy.archiveTitle : copy.title}</h4>
      {state.kind === 'error' && <p>{copy.unavailable}</p>}
      {state.kind === 'maze-unavailable' && <p role="status">{archived ? copy.archiveUnavailable : copy.unavailable}</p>}
      {state.kind === 'ok' && (
        <>
          {state.entries.length === 0 ? (
            <p>{archived ? copy.archiveEmpty : copy.empty}</p>
          ) : (
            <ol>
              {state.entries.map((entry) => (
                <li key={entry.username}>
                  <span>{entry.rank}</span>
                  <span>u/{entry.username}</span>
                  <span>{copy.cost(entry.cost)}</span>
                </li>
              ))}
            </ol>
          )}
          {state.you && <p className="leaderboard-you">{copy.you(state.you.rank, state.total)}</p>}
          {state.you?.beat !== null && state.you?.beat !== undefined && (
            <p className="leaderboard-beat">{copy.beat(state.you.beat)}</p>
          )}
          <Distribution
            distribution={state.distribution}
            par={par}
            playerCost={state.you?.cost ?? null}
          />
        </>
      )}
    </section>
  );
}
