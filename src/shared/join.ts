export type JoinControlState = 'ready' | 'posting' | 'done' | 'fallback';

export function joinStateAfterAttempt(succeeded: boolean): 'done' | 'fallback' {
  return succeeded ? 'done' : 'fallback';
}
