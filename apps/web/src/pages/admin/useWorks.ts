import { useEffect, useState } from 'react';

import type { Work } from '@portfolio/shared/works';
import { toast } from '@shared/design-system/dashboard';

import { listWorks, orderWorks, updateWork, type Failure } from './client.ts';
import { FAILURE_WORDS } from './words.ts';

export type WorksState =
  | { status: 'loading' }
  | { status: 'failed'; failure: Failure }
  | { status: 'ready'; works: Work[] };

/** The works in the order of `ids`. A work the ids do not name is a new one, which comes first. */
const inOrder = (works: Work[], ids: number[]) =>
  [...works].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));

/**
 * The works, in their order. A move and a switch show at once, and are taken back when the server
 * refuses them. `onSignedOut` must keep its identity between draws.
 */
export function useWorks(onSignedOut: () => void) {
  const [state, setState] = useState<WorksState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [moving, setMoving] = useState(false);
  // The works whose switch waits for its answer.
  const [switching, setSwitching] = useState<readonly number[]>([]);

  useEffect(() => {
    let live = true;
    void listWorks().then((answer) => {
      if (!live) return;
      if (answer.ok) setState({ status: 'ready', works: answer.data });
      else if (answer.failure.kind === 'signed_out') onSignedOut();
      else setState({ status: 'failed', failure: answer.failure });
    });
    return () => {
      live = false;
    };
  }, [attempt, onSignedOut]);

  const change = (next: (works: Work[]) => Work[]) => {
    setState((current) =>
      current.status === 'ready' ? { status: 'ready', works: next(current.works) } : current,
    );
  };
  const replace = (next: Work) => {
    change((works) => works.map((work) => (work.id === next.id ? next : work)));
  };
  const say = (title: string, { kind }: Failure) => {
    if (kind === 'signed_out') onSignedOut();
    else toast.error(title, { description: FAILURE_WORDS[kind] });
  };

  return {
    state,
    moving,
    switching,
    retry: () => {
      setState({ status: 'loading' });
      setAttempt((current) => current + 1);
    },
    /** Puts a saved work in the list: in its place, or first when it is new. */
    put: (saved: Work) => {
      change((works) =>
        works.some((work) => work.id === saved.id)
          ? works.map((work) => (work.id === saved.id ? saved : work))
          : [saved, ...works],
      );
    },
    move: async (ids: number[]) => {
      if (state.status !== 'ready') return;
      const before = state.works.map((work) => work.id);
      setMoving(true);
      change((works) => inOrder(works, ids));
      const answer = await orderWorks({ ids });
      if (!answer.ok) {
        // A list that changed elsewhere is loaded again; any other failure takes the move back.
        const again = answer.failure.kind === 'changed' ? await listWorks() : null;
        if (again?.ok) {
          change(() => again.data);
          toast.warning('ما انحفظ الترتيب.', {
            description: 'تغيّرت القائمة من مكان ثاني، فحمّلناها من جديد. رتّبها مرة ثانية.',
          });
        } else {
          change((works) => inOrder(works, before));
          say('ما انحفظ الترتيب.', answer.failure);
        }
      }
      setMoving(false);
    },
    show: async (id: number, visible: boolean) => {
      if (switching.includes(id) || state.status !== 'ready') return;
      const before = state.works.find((work) => work.id === id);
      if (before === undefined) return;
      setSwitching((current) => [...current, id]);
      // The switch takes a date away, as the server does.
      replace({ ...before, visible, showAt: null });
      const answer = await updateWork(id, { visible });
      if (!answer.ok) {
        replace(before);
        say(visible ? 'ما ظهر العمل.' : 'ما انخفى العمل.', answer.failure);
      }
      setSwitching((current) => current.filter((other) => other !== id));
    },
  };
}

export type Works = ReturnType<typeof useWorks>;
