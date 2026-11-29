import { useEffect, useRef, useState } from 'react';
import type { LeaderboardResponse } from '../shared/api';
import { STRINGS } from '../shared/strings';

type BoardState =
  | { readonly kind: 'loading' }
  | { readonly kind: 'error' }
  | {
      readonly kind: 'ok';
      readonly entries: readonly {
        readonly rank: number;
        readonly username: string;
        readonly cost: number;
      }[];
      readonly total: number;
      readonly you: { readonly rank: number; readonly cost: number } | null;
    };

export default function Leaderboard() {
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
        if (result.status !== 'ok') throw new Error('Leaderboard unavailable');
        setState({
          kind: 'ok',
          entries: result.entries,
          total: result.total,
          you: result.you,
        });
      } catch {
        setState({ kind: 'error' });
      }
    })();
  }, []);

  return (
    <section className="leaderboard" aria-labelledby="leaderboard-title">
      <h4 id="leaderboard-title">{copy.title}</h4>
      {state.kind === 'error' && <p>{copy.unavailable}</p>}
      {state.kind === 'ok' && (
        <>
          {state.entries.length === 0 ? (
            <p>{copy.empty}</p>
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
        </>
      )}
    </section>
  );
}
