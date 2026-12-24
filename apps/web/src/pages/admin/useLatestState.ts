import { useCallback, useRef, useState } from 'react';

/** State whose newest value a long task can read when it ends, whatever was drawn when it began. */
export function useLatestState<T>(initial: () => T) {
  const [value, setValue] = useState(initial);
  const latest = useRef(value);
  const change = useCallback((next: (current: T) => T) => {
    latest.current = next(latest.current);
    setValue(latest.current);
  }, []);
  const read = useCallback(() => latest.current, []);
  return [value, change, read] as const;
}
