export type ShareControlState = 'idle' | 'posting' | 'done' | 'error';

export function initialShareControlState(shared: boolean): ShareControlState {
  return shared ? 'done' : 'idle';
}
