import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { PlaceholderPage } from '@pages/site';

const root = document.getElementById('root');
if (!root) {
  throw new Error('index.html has no #root element: restore <div id="root"></div> in its body.');
}

createRoot(root).render(
  <StrictMode>
    <PlaceholderPage />
  </StrictMode>,
);
