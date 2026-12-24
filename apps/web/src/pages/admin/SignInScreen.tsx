import type { ReactNode } from 'react';

import { Button, LogInIcon } from '@shared/design-system';
import { Alert, AlertDescription } from '@shared/design-system/dashboard';

type SignInScreenProps = {
  signInReady: boolean;
  /** Why the owner is here again: the session ended, or a sign-in did not work. */
  notice: ReactNode;
};

export function SignInScreen({ signInReady, notice }: SignInScreenProps) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 p-6 text-center">
      <h1 className="text-heading-1">لوحة التحكم</h1>
      {signInReady ? (
        <>
          {notice !== null && (
            <Alert variant="warning" role="alert">
              <AlertDescription>{notice}</AlertDescription>
            </Alert>
          )}
          <Button asChild variant="main" size="lg">
            <a href="/api/v1/admin/sign-in">
              <LogInIcon aria-hidden />
              ادخل بحساب GitHub
            </a>
          </Button>
        </>
      ) : (
        <Alert variant="warning">
          <AlertDescription>الدخول غير مجهّز بعد.</AlertDescription>
        </Alert>
      )}
    </main>
  );
}
