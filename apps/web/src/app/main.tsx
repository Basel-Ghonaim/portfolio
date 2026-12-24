import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';

import { SitePage } from '@pages/site';
import { DirectionProvider } from '@shared/design-system';

// The dashboard is a download of its own: a visitor never pays for it.
const AdminPage = lazy(async () => ({ default: (await import('@pages/admin')).AdminPage }));

// The server answers two addresses with this app: / and /admin.
const isDashboard = /^\/admin(\/|$)/.test(window.location.pathname);

const root = document.getElementById('root');
if (!root) {
  throw new Error('index.html has no #root element: restore <div id="root"></div> in its body.');
}

createRoot(root).render(
  <StrictMode>
    <DirectionProvider dir="rtl">
      {isDashboard ? (
        <Suspense fallback={null}>
          <AdminPage />
        </Suspense>
      ) : (
        <SitePage />
      )}
    </DirectionProvider>
  </StrictMode>,
);
