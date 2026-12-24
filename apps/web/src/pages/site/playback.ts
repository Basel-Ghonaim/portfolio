// One video plays on the page at a time, the layers included. Whatever starts says so here, and the
// one before it is paused.

export type Player = { pause: () => void };

let current: Player | null = null;

export function startPlayback(player: Player) {
  const previous = current;
  current = player;
  if (previous !== null && previous !== player) previous.pause();
}

export function endPlayback(player: Player) {
  if (current === player) current = null;
}

export function isAnotherPlaying(player: Player): boolean {
  return current !== null && current !== player;
}
