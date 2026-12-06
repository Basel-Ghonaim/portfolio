# Frontend Architecture

These are the rules of `apps/web`: its zones, its two page groups, how public pages render, how a capability is laid out, where state lives, the transport, the dashboard's forms, the design-system layer, and the performance budget. Why it is one single-page application with server-injected HTML is explained in [ADR 0002](../architecture/adr/0002-application-shape-and-rendering.md). Interface languages are covered in [localisation](localisation.md).

> A sensor marked *planned* does not exist yet. Its trigger is listed in [harness › Sensors](../development/harness.md#4-sensors).

## 1. Zones

**app assembles · pages compose · features own · shared provides**

| Zone | Owns | May import |
|---|---|---|
| `app/` | The composition root: providers, the router, and bootstrap | pages, features, shared |
| `pages/` | One folder per page group (§2): its routes and layouts, and the loading, empty, and error states of what it arranges. The only zone that combines features | features, shared |
| `features/` | One folder per capability: a fact and the operations on it | shared |
| `shared/` | The platform: the design-system layer, the transport, errors, localisation, preferences, and small helpers | shared |

Imports go one way only: `app → pages → features → shared`. Siblings never import each other, whether feature to feature or page group to page group. Imports use path aliases (`@app`, `@pages`, `@features`, `@shared`) and `index.ts` entries only. **Enforced:** `lint` boundaries.

## 2. Page groups

| Group | Routes | For |
|---|---|---|
| `site` | `/en/…` and `/ar/…` ([D6-06](../product/decisions/06-languages-and-urls.md)) | Visitors |
| `dashboard` | `/admin/…` | The owner, signed in |

The site never imports dashboard code. The dashboard loads as a separate chunk, only when `/admin` is opened, so visitors never download it ([ADR 0002](../architecture/adr/0002-application-shape-and-rendering.md)). **Enforced:** `budget` and `lint`.

## 3. Rendering

For every public URL, the server sends the application HTML with these injected ([ADR 0002](../architecture/adr/0002-application-shape-and-rendering.md)):
- `lang` and `dir` on `<html>`, from the URL's language prefix;
- the page's title, description, and share-preview tags, in the page's language ([D8-14](../product/decisions/08-media-and-cv.md));
- a preload hint for the cover image, on project pages;
- the page's initial public data, embedded, so the page renders without another request.

The inline pre-paint script sets only the theme: the stored choice, otherwise the device's setting ([D3-11](../product/decisions/03-public-structure.md); [tokens §3](design-system/tokens.md#3-themes)). **Enforced:** `test:unit` and `test:e2e`, in both directions. For the injected HTML, **enforced:** the post-deploy smoke test for `lang` and `dir`; the share tags in it, and `test:e2e`, planned.

**Search readiness** ([D1-05](../product/decisions/01-goals-and-audience.md)):
- `noindex` applies to `/admin`, including the owner's Preview, and to preview deployments.
- Drafts and archived projects are never served: their URLs answer Not Found ([security §4](../backend/security.md#4-public-visibility); [D6-14](../product/decisions/06-languages-and-urls.md)).
- None of these is in the sitemap.

**Enforced:** `test:e2e` (planned).

## 4. Capabilities

A capability's folder is grouped by the kind of code:

```
features/<capability>/
  index.ts      the only way in
  repository/   the calls to the API, through the transport (§6)
  hooks/        queries, mutations, and form hooks
  components/   presentation only
  services/     plain, non-React helpers
  types/        types that several files of the capability share
```

- **A folder the capability does not need is absent.** Each file holds one component, one hook, or one responsibility, and is named after what it holds.
- **Components present; hooks prepare.** A component renders what its hook gives it, ready to show: values, actions, states, and errors as text. It never touches an `AppError`, an error code, or the transport.
- **A feature exports UI first.** It exports a hook only when a page needs the capability's data to compose something the feature does not own. Nothing internal leaves `index.ts`.
- **Features know no routes.** Links are props the page passes. A component that combines several capabilities lives in the page.

**Review only.**

## 5. State

| State | Lives in |
|---|---|
| A public page's data | The data embedded in its HTML (§3) |
| The dashboard's server data | TanStack Query |
| What a link must keep: the project filter and the language | The URL ([D6-11](../product/decisions/06-languages-and-urls.md)) |
| Device preferences: the theme, and the language saved by the switcher ([D6-10](../product/decisions/06-languages-and-urls.md); [localisation §3](localisation.md#3-choosing-the-language)) | Browser storage, through one module |
| A component's own state | `useState`; React context when several components share it |

There is no global store library ([ADR 0007](../architecture/adr/0007-supporting-libraries.md)). **Review only.**

## 6. Transport and errors

- **One small wrapper over native `fetch`**, in `shared/api`, reaches `/api/v1` on the same origin and unwraps the envelope ([API contract §2](../api/api-contract.md#2-response-envelope); [ADR 0007](../architecture/adr/0007-supporting-libraries.md)).
- **One normaliser** turns any failure (an error envelope, a network failure, a timeout) into an `AppError` that carries the type, status, code, field errors, and request id. Screens choose their text from `code ?? type`, and no raw error reaches a component.
- **Retries live in one place**, the transport. Reads may be retried; writes never are.

**Review only.**

## 7. Forms

Dashboard forms use react-hook-form with the shared Zod schemas:
- the browser names a failure the way the server does: each field shows the field-error code the server would send ([shared package §4](../architecture/shared-package.md#4-rules-both-sides-compute));
- the server's field errors land on their fields, the first invalid field takes the focus, and the submit button stays enabled;
- leaving a page with unsaved changes asks for confirmation, and an expired session never loses unsaved work: the form keeps its values while the owner signs in again ([D10-04](../product/decisions/10-security-and-operations.md)).

**Enforced:** `test:component` (planned).

Every asynchronous view shows clear loading, empty, success, and error states ([D11-08](../product/decisions/11-quality-and-acceptance.md)). **Review only.**

## 8. The design-system layer

The layer lives in `apps/web/src/shared/design-system/`. It exports to the rest of the app and never imports from it ([ADR 0002](../architecture/adr/0002-application-shape-and-rendering.md)). **Enforced:** `lint`.

Its tokens and themes are described in [tokens](design-system/tokens.md), and its font and text styles in [typography](design-system/typography.md). The components and icons documents are [deferred](../README.md#deferred-documents); until they exist, these rules hold:
- **Semantic tokens only:** no raw colour, font, or arbitrary value outside the layer ([tokens §6](design-system/tokens.md#6-how-tailwind-consumes-the-tokens)). **Enforced:** `check:classes`; the choice of role, review only.
- **Logical properties only.** Use `ms-4`, `ps-2`, and `text-start`, never physical ones such as `ml-4` or `text-left`, so every screen works in RTL and LTR. **Enforced:** `check:classes`.
- **Components hold no text.** Every word arrives as a prop ([localisation §4](localisation.md#4-catalogues)).
- **Icons go through one wrapper.** Decorative icons are hidden from screen readers. An icon-only button has an accessible name in both languages. Directional icons are mirrored in Arabic; logos and the play icon are not.
- **Brand logos** are the brands' official SVGs, added as components and used according to each brand's guidelines ([ADR 0007](../architecture/adr/0007-supporting-libraries.md)).
- **Targets** are at least 24 × 24 px (WCAG 2.2, criterion 2.5.8). **Enforced:** `test:e2e` (planned), which measures in a real browser.
- **Motion** respects the visitor's reduced-motion setting ([tokens §5](design-system/tokens.md#5-other-scales)). **Enforced:** `test:unit`.
- **Both themes are complete**, with the same tokens, and every colour pair in use passes the contrast test ([tokens §4](design-system/tokens.md#4-contrast-and-visibility); [testing §4](../development/testing.md#4-what-is-always-tested)). **Enforced:** `test:unit`.

**Review only**, except where a sensor is named.

## 9. Performance

- The public site's initial JavaScript is at most **150 KB gzip** ([ADR 0002](../architecture/adr/0002-application-shape-and-rendering.md)). **Enforced:** `budget`.
- The dashboard, and the libraries only the dashboard uses, never reach the site's first download (§2).
- The analytics script loads after the page and does not count toward the budget ([ADR 0005](../architecture/adr/0005-analytics.md)).
- The performance targets are those of [D11-01](../product/decisions/11-quality-and-acceptance.md). `lighthouse` reports them on every pull request, without blocking.
