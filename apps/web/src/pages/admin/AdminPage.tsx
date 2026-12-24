import { useEffect, useState } from 'react';

import { SIGN_IN_ERRORS, type SignInError } from '@portfolio/shared/admin';
import { Button, CircleAlertIcon, EmptyState, Spinner } from '@shared/design-system';
import { Toaster } from '@shared/design-system/dashboard';

import { Dashboard } from './Dashboard.tsx';
import { SignInScreen } from './SignInScreen.tsx';
import { useSession } from './useSession.ts';
import { FAILURE_WORDS, RETRY, SESSION_ENDED } from './words.ts';

const SIGN_IN_ERROR_WORDS: Record<SignInError, string> = {
  refused: 'هذا الحساب غير مسموح له بالدخول.',
  failed: 'ما تم الدخول. جرّب مرة ثانية.',
  setup: 'الدخول غير مجهّز بعد.',
};

/** The dashboard: one page, for the owner's account only. The server decides who that is. */
export function AdminPage() {
  useEffect(() => {
    document.title = 'لوحة التحكم';
  }, []);

  return (
    <>
      <AdminScreen />
      <Toaster label="الإشعارات" closeLabel="أغلق الإشعار" position="bottom-center" />
    </>
  );
}

function AdminScreen() {
  const { session, retry, end, leave } = useSession();
  const [signInError] = useState(() => signInErrorIn(window.location.search));

  // Said once: a reload, or the address sent to someone, does not say it again.
  useEffect(() => {
    if (window.location.search === '') return;
    window.history.replaceState(window.history.state, '', window.location.pathname);
  }, []);

  switch (session.status) {
    case 'loading':
      return (
        <main className="flex min-h-dvh items-center justify-center">
          <Spinner label="جارٍ التحميل" />
        </main>
      );
    case 'failed':
      return (
        <main className="flex min-h-dvh items-center justify-center">
          <EmptyState
            role="alert"
            titleAs="h1"
            icon={<CircleAlertIcon />}
            title="ما قدرنا نفتح لوحة التحكم"
            description={FAILURE_WORDS[session.failure.kind]}
          >
            <Button type="button" onClick={retry}>
              {RETRY}
            </Button>
          </EmptyState>
        </main>
      );
    case 'out':
      return (
        <SignInScreen
          signInReady={session.signInReady}
          notice={session.ended ? SESSION_ENDED : signInError && SIGN_IN_ERROR_WORDS[signInError]}
        />
      );
    case 'in':
      return (
        <Dashboard
          uploadsReady={session.uploadsReady}
          onSignedOut={end}
          onSignOut={() => {
            void leave();
          }}
        />
      );
  }
}

/** Why the last sign-in came back without a session. A word the page does not know is a failure. */
function signInErrorIn(search: string): SignInError | null {
  const error = new URLSearchParams(search).get('error');
  if (error === null) return null;
  return SIGN_IN_ERRORS.find((known) => known === error) ?? 'failed';
}
