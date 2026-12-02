# Engineering Principles

These code-design rules apply to the whole repository: mindset, dependencies, patterns, TypeScript, cost and providers, reuse, naming, and comments. Each rule is a default, not a law; a deviation must be deliberate and recorded ([§11](#11-deviations)). The backend's and the frontend's own rules are in their own documents.

> A sensor marked *planned* does not exist yet. Its trigger is listed in [harness › Sensors](harness.md#4-sensors).

## 1. Mindset

Simplicity over cleverness · maintainability first · explicit over magic · design for change · solutions proportionate to a personal project ([PRD §3](../product/PRD.md#3-core-principles)).

**Put the boundary in now; build the generalisation at the second instance.** Do not add a registry, a strategy layer, or an abstraction before a second real case exists. Do not add a parameter, an option, or a callback that no caller passes.

## 2. Design rules

- **One reason to change** per file, function, or module.
- **Extend by adding** a file or a map entry, not by growing an `else if` chain.
- **Swappable ports:** any implementation of a port, such as a repository or the media store, can replace another.
- **No unused inputs:** a unit never receives fields or props it does not use.
- **Business logic never imports** the HTTP layer, the ORM, or a provider's SDK directly.

## 3. Dependencies

- **Dependencies point one way.** In the web: `app → pages → features → shared` ([frontend §1](../frontend/architecture.md#1-zones)). In the API: `routes → controller → service → repository` ([backend §2](../backend/conventions.md#2-layers)).
- **The two apps never import each other.** Both import the [shared package](../architecture/shared-package.md).
- **No cycles,** and no imports between sibling features. A folder is reached through its `index.ts` only.
- **Cross-cutting concerns live once:** authorization, validation, errors, and logging.

**Enforced:** `lint` boundary and import rules (planned).

## 4. Patterns

- **Repositories own all Prisma access.** Services never import Prisma or Express. **Enforced:** `lint` restricted imports (planned).
- **One typed error shape** on each side: an `AppError` on the server and another in the web.
- **Factory functions** are used, not classes or containers. A unit receives only its real dependencies.
- **Pure mappers** sit at the boundaries. A database row becomes a response through a pure function.
- **Validation schemas are shared** from the [shared package](../architecture/shared-package.md), used by both the dashboard's forms and the API.

## 5. TypeScript

Strict mode everywhere. Prefer inference. Use `satisfies` rather than annotations for literals, and discriminated unions for variants and states. Never use `any`: use `unknown` and narrow it at the boundary. **Enforced:** `typecheck` and `lint` (planned).

## 6. Security, performance, accessibility

- **Never trust the client.** Validate every input at the boundary, and decide authorization on the server ([security](../backend/security.md)).
- **Keep the public site light.** Its initial JavaScript budget comes from [ADR 0002](../architecture/adr/0002-application-shape-and-rendering.md) and is checked ([frontend §9](../frontend/architecture.md#9-performance)). Avoid N+1 queries, and run independent work in parallel. Paginate a list only when it can grow without bound ([API contract §1](../api/api-contract.md#1-conventions)).
- **Accessible by default**, to WCAG 2.2 AA ([D11-02](../product/decisions/11-quality-and-acceptance.md); [testing §5](testing.md#5-accessibility)).
- **A failing secondary service never breaks a page.** If the analytics, the video player, or the media host fails, only its own part is unavailable ([D10-07](../product/decisions/10-security-and-operations.md)). **Review only.**

## 7. Cost and providers

- **Zero cost.** No service may require a payment card or be able to charge money. Every service stops at its free limits rather than billing ([ADR 0003](../architecture/adr/0003-hosting-database-and-media.md)). **Review only.**
- **Fewest providers.** Adding a provider needs an ADR. **Review only.**
- **Portability.** Code stays provider-neutral: a standard Express application, a standard PostgreSQL connection, and each provider behind a small internal interface, such as the media store or the analytics tracking. Every provider setting is an environment variable ([ADR 0003](../architecture/adr/0003-hosting-database-and-media.md), [ADR 0005](../architecture/adr/0005-analytics.md)). **Review only.**

## 8. Reuse from Masaha

Masaha, the owner's other project, is a reference. Reuse from it is **copy and own**:
- copied code becomes this repository's own and evolves separately, with no shared package, no submodule, and no synchronisation;
- everything Masaha-specific is removed: names, texts, and styles for features this product does not have;
- third-party licence notices travel with the copied files;
- recording where a file came from is optional.

**Review only.** The Masaha folder is never written to ([harness §5](harness.md#5-hooks)).

## 9. Naming

| Item | Convention | Example |
|---|---|---|
| Files | camelCase | `projectMapper.ts` |
| React components | PascalCase | `ProjectCard.tsx` |
| Types and interfaces | PascalCase | `ProjectSummary` |
| Constants | UPPER_SNAKE_CASE | `MAX_IMAGE_BYTES` |
| Error codes | UPPER_SNAKE_CASE | `SLUG_TAKEN` |
| URL paths | kebab-case | `/api/v1/admin/contact-channels` |
| Database tables and columns | snake_case, mapped with Prisma `@map` | `project_categories.category_id` |
| Copy keys | dot.separated camelCase | `projects.filter.all` |
| Shared schemas and their types | `<action><Resource>Schema`, `<Action><Resource>Request` | `createProjectSchema` |

Concepts are named with the [glossary](../product/glossary.md)'s terms. **Enforced:** `lint` naming rules where one exists (planned); otherwise review only.

## 10. Comments

Comments explain why, not what. Code and test names carry no pull request numbers, task codes, TODO narration, or roadmap notes. A pointer such as "see ADR 0004" is fine. **Review only.**

## 11. Deviations

Each rule here is a default. A deviation is deliberate and recorded, never silent. It goes in the pull request description, or in an ADR when it meets the threshold ([documentation §7](../architecture/documentation.md#7-when-documents-change)). **Review only.**
