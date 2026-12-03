import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { directionOf, languageOfPath } from '@portfolio/shared/core';
import { PlaceholderPage } from '@pages/site';
import { CATALOGUES } from '@shared/copy';
import { DirectionProvider } from '@shared/design-system';
import { setupLocalisation, useLanguage } from '@shared/localisation';
import type { LanguageSource } from '@shared/localisation';
import { setupTheme } from '@shared/preferences';

// The page's language comes from its URL, by the rule the server uses (docs/frontend/localisation.md
// §3), and changes when the history moves.
const urlLanguage: LanguageSource = {
  current: () => languageOfPath(window.location.pathname),
  subscribe: (listener) => {
    window.addEventListener('popstate', listener);
    return () => {
      window.removeEventListener('popstate', listener);
    };
  },
};

setupTheme();
setupLocalisation({ catalogues: CATALOGUES, language: urlLanguage });

/** The tree, in the direction of the page's language (docs/frontend/localisation.md §2). */
function Root() {
  return (
    <DirectionProvider dir={directionOf(useLanguage())}>
      <PlaceholderPage />
    </DirectionProvider>
  );
}

const root = document.getElementById('root');
if (!root) {
  throw new Error('index.html has no #root element: restore <div id="root"></div> in its body.');
}

createRoot(root).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
