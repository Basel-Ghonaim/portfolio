import { useCallback, useEffect, useState } from 'react';

import { toast } from '@shared/design-system/dashboard';

import { getSession, signOut, type Failure } from './client.ts';
import { FAILURE_WORDS } from './words.ts';

export type Session =
  | { status: 'loading' }
  | { status: 'failed'; failure: Failure }
  /** `ended`: there was a session, and the server no longer takes it. */
  | { status: 'out'; signInReady: boolean; ended: boolean }
  | { status: 'in'; uploadsReady: boolean };

/** Whether the owner is signed in, asked once, and again only when asking failed. */
export function useSession() {
  const [session, setSession] = useState<Session>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    void getSession().then((answer) => {
      if (!live) return;
      if (!answer.ok) {
        setSession({ status: 'failed', failure: answer.failure });
        return;
      }
      const { signedIn, signInReady, uploadsReady } = answer.data;
      setSession(
        signedIn ? { status: 'in', uploadsReady } : { status: 'out', signInReady, ended: false },
      );
    });
    return () => {
      live = false;
    };
  }, [attempt]);

  const retry = () => {
    setSession({ status: 'loading' });
    setAttempt((current) => current + 1);
  };

  /** Any request that answers 401 ends here. */
  const end = useCallback(() => {
    setSession({ status: 'out', signInReady: true, ended: true });
  }, []);

  const leave = async () => {
    const answer = await signOut();
    if (answer.ok || answer.failure.kind === 'signed_out') {
      setSession({ status: 'out', signInReady: true, ended: false });
    } else {
      toast.error('ما تم تسجيل الخروج.', { description: FAILURE_WORDS[answer.failure.kind] });
    }
  };

  return { session, retry, end, leave };
}
