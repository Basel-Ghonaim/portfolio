import { useCallback, useEffect, useRef, useState } from 'react';

import { keptTarget, type FormTarget } from './workDraft.ts';

/**
 * Which form is open, kept in the browser's history: opening one adds an entry, so the back button
 * leaves the form and not the page. Leaving a form with unsaved changes asks first.
 */
export function useFormRoute() {
  // A form that lost its session or its page opens again.
  const [target, setTarget] = useState(() => keptTarget() ?? targetIn(window.history.state));
  // The last form open, so the list gives the focus back to its row.
  const [last, setLast] = useState(target);
  const [asking, setAsking] = useState(false);
  const dirty = useRef(false);
  const leaving = useRef(false);

  useEffect(() => {
    if (target !== null && targetIn(window.history.state) !== target) {
      window.history.pushState({ form: target }, '');
    }
  }, [target]);

  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      const next = targetIn(event.state);
      if (target !== null && next !== target && dirty.current && !leaving.current) {
        // The browser has already left the form's entry: it is put back, and the form asks.
        window.history.pushState({ form: target }, '');
        setAsking(true);
        return;
      }
      leaving.current = false;
      setAsking(false);
      setTarget(next);
      if (next !== null) setLast(next);
    };
    // The list moves to the row that was open; the browser's own scrolling would undo it.
    window.history.scrollRestoration = 'manual';
    window.addEventListener('popstate', onPopState);
    return () => {
      window.history.scrollRestoration = 'auto';
      window.removeEventListener('popstate', onPopState);
    };
  }, [target]);

  const setDirty = useCallback((next: boolean) => {
    dirty.current = next;
  }, []);

  return {
    target,
    last,
    /** The open form has unsaved changes and was asked to close. */
    asking,
    setDirty,
    open: (next: FormTarget) => {
      setTarget(next);
      setLast(next);
    },
    leave: () => {
      if (dirty.current) setAsking(true);
      else window.history.back();
    },
    stay: () => {
      setAsking(false);
    },
    /** Leaves without asking, to the row of `saved` when there is one. */
    leaveNow: (saved?: number) => {
      leaving.current = true;
      if (saved !== undefined) setLast(saved);
      window.history.back();
    },
  };
}

export type FormRoute = ReturnType<typeof useFormRoute>;

function targetIn(state: unknown): FormTarget | null {
  if (typeof state !== 'object' || state === null || !('form' in state)) return null;
  const { form } = state;
  return form === 'new' || typeof form === 'number' ? form : null;
}
