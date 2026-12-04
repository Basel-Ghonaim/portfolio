# Testing

This document says where each behaviour is proven: the test lanes, what each lane owns, the rules every test follows, and what must always be tested. The tools and the CI jobs were decided in [ADR 0008](../architecture/adr/0008-testing-and-ci-cd.md). This document holds the rules for applying them.

> A sensor marked *planned* does not exist yet. Its trigger is listed in [harness › Sensors](harness.md#4-sensors).

## 1. The assignment rule

A behaviour is proven in the lane of the **single unit that decides it**: one behaviour, one lane. To check, ask: *if this test were deleted, would the behaviour still be proven elsewhere?* If it would, one of the two tests is redundant. **Review only.**

| The answer depends on | Lane |
|---|---|
| Inputs only | Unit |
| React rendering and interaction | Component |
| What the real server and database do | API |
| The whole system in a browser | End-to-end |

## 2. Lanes

| Lane | Tools | Owns | Never |
|---|---|---|---|
| **Unit** (`*.unit.test.ts`) | Vitest | Pure rules, mappers, validators, the shared package's rules, catalogue parity, the token contrast test | Rendering, the network, the database |
| **Component** (`*.component.test.tsx`) | Vitest, Testing Library, vitest-axe | Components and hooks: their states, labels, focus, and forms | Layout and visuals; a real server |
| **API** (`*.api.test.ts`) | Vitest, Supertest, a real PostgreSQL | Endpoints end to end: validation, authorization, persistence, the envelope | Mocking Prisma |
| **End-to-end** (`*.e2e.ts`) | Playwright | The priority flows in a real browser, with accessibility checks. Runs on Chromium for every pull request, and on Firefox and WebKit every week | Re-proving what lower lanes prove |
| **Manual** | A browser, a keyboard, a screen reader | The manual pass in §5, and visual review | Being the only proof of a behaviour |

A file's suffix names its lane, and each lane's script runs only its own files. **Enforced:** the lane scripts, and a check in `test:unit` that fails when a test file matches no lane.

## 3. Rules that bind every test

1. Deleting the test tooling leaves production complete.
2. No production code exists only to serve a test.
3. A seam is a real dependency the code already receives, never a module replaced with `vi.mock`. Examples are a port (the clock, the media store, GitHub's identity) and the web's fetch wrapper.
4. If a test needs a change to production code, keep the change only if production is better for it anyway.
5. **Seen failing.** A new test is seen failing in its lane before the code that makes it pass. A test for existing code is proven by reverting that code once. A failing test is never committed.
6. **Name the break.** Every test can name the production change that would make it fail. Its expectations are written by hand, never computed by the code under test.
7. **Make the break.** For a security, transaction, or ordering property, the author makes that change once, sees the test fail, and restores the code.

**Review only.**

## 4. What is always tested

**The priority tests** of [PRD §13.1](../product/PRD.md#131-priority-tests-d11-05) ([D11-05](../product/decisions/11-quality-and-acceptance.md)) each have a default lane. The task that builds a test confirms its lane.

| Priority test | Default lane |
|---|---|
| 1. Any account other than the owner's is rejected | API |
| 2. Drafts and archived projects never reach visitors, by any URL | API, end-to-end |
| 3. Unpublished changes stay invisible until they are published | API |
| 4. Incomplete bilingual content is blocked, and the missing fields are listed | Unit (the shared rule), API, component |
| 5. An old slug redirects in one step | API |
| 6. The language switcher keeps the page and the filter | End-to-end |
| 7. Upload limits are enforced, and partial failures are handled | API (the signature), component (the uploader) |
| 8. The CV link stays the same when the file is replaced | API |
| 9. A backup restores into a clean environment | Manual, before launch and every six months ([ADR 0006](../architecture/adr/0006-backups.md)) |

**Also always tested:**
- every admin endpoint answers 401 without a session, and with an ended one ([security §3](../backend/security.md#3-authorization));
- both catalogues have the same keys and parameters ([localisation §4](../frontend/localisation.md#4-catalogues));
- both themes define the same tokens, and the contrast test covers every colour pair in use: 4.5:1 for text, and 3:1 for UI components and focus indicators;
- the pre-paint script sets the stored theme, or else the device's, in both directions.

**Enforced:** the catalogue parity, in `typecheck` and `test:unit`; the themes and the contrast test, and the pre-paint script, in `test:unit` and `test:e2e`; the 401 test, planned.

There is no numeric coverage target: critical flows come first ([ADR 0008](../architecture/adr/0008-testing-and-ci-cd.md)).

## 5. Accessibility

The target is WCAG 2.2 AA, for both the public site and the dashboard ([D11-02](../product/decisions/11-quality-and-acceptance.md)).

- **Component lane:** vitest-axe runs with the WCAG 2.2 AA rules and the `target-size` rule enabled. It cannot check contrast, because jsdom has no layout, so the token contrast test covers contrast instead. **Enforced:** `test:component`.
- **End-to-end lane:** axe runs in a real browser, where it also checks the real contrast. **Enforced:** `test:e2e`.
- **The manual pass** runs before a release and on UI changes. It uses only the keyboard and then a screen reader, in RTL and LTR and in both themes, from 320 px wide ([D11-04](../product/decisions/11-quality-and-acceptance.md)). It also covers the criteria tools miss: 2.4.11 Focus Not Obscured, 2.5.7 Dragging Movements, 3.2.6 Consistent Help, 3.3.7 Redundant Entry, and 3.3.8 Accessible Authentication. **Review only.**

## 6. Test data and external services

- Tests use a real PostgreSQL: Docker Compose locally, and a temporary service container in CI. Tests never use Neon.
- Cloudinary, GitHub, and Umami are replaced by fakes behind their ports. Tests need no internet access and no real accounts.
- Browser tests sign in by creating a session in the test database and setting its cookie. The code has no test-only route.

These rules restate [ADR 0008](../architecture/adr/0008-testing-and-ci-cd.md#test-tools), which holds the decision and its reasons. **Review only.**

## 7. Where tests run

CI runs every lane on every pull request, and the weekly workflow adds Firefox and WebKit. Which job runs what, and each job's status, is listed in [harness §4](harness.md#4-sensors).
