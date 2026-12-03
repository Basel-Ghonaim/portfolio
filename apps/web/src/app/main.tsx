import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { PlaceholderPage } from '@pages/site';
import { setupTheme } from '@shared/preferences';

// The pre-paint script in index.html painted the theme; this keeps it current
// (docs/frontend/design-system/tokens.md §3).
setupTheme();

const root = document.getElementById('root');
if (!root) {
  throw new Error('index.html has no #root element: restore <div id="root"></div> in its body.');
}

createRoot(root).render(
  <StrictMode>
    <PlaceholderPage />
  </StrictMode>,
);
