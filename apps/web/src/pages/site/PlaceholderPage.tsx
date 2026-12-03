import { useCopy } from '@shared/copy';

// A deliberate, temporary exception to "no hard-coded content" (D3-05, D3-06): until the public
// site reads the owner's name from the dashboard, the name lives here, once, the same in both
// languages. React renders it as the page's <title> and its <h1>.
const SITE_NAME = 'Basel Ghoneim';

/** The page every URL shows until the public site is built. */
export function PlaceholderPage() {
  const copy = useCopy();
  return (
    <main>
      <title>{SITE_NAME}</title>
      <h1 className="text-heading-1">{SITE_NAME}</h1>
      <p className="text-body text-muted-foreground">{copy.site.placeholder.notice}</p>
    </main>
  );
}
