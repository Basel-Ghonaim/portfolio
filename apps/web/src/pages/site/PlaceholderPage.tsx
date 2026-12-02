// A deliberate, temporary exception to "no hard-coded content" (D3-05, D3-06): until the public
// site reads the owner's name from the dashboard, the name lives here, once, the same in both
// languages. React renders it as the page's <title> and its <h1>.
const SITE_NAME = 'Basel Ghoneim';

/** The page every URL shows until the public site is built. */
export function PlaceholderPage() {
  return (
    <main>
      <title>{SITE_NAME}</title>
      <h1>{SITE_NAME}</h1>
    </main>
  );
}
