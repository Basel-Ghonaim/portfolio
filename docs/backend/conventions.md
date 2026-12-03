# Backend Conventions

These are the rules every part of `apps/api` follows: its layout, layers, modules, validation, errors, data conventions, transactions, environments, logging, and time. They are rules to build against. The payloads are owned by the [API contract](../api/api-contract.md), the security mechanisms by [security](security.md), and where tests go by [testing](../development/testing.md).

> A sensor marked *planned* does not exist yet. Its trigger is listed in [harness › Sensors](../development/harness.md#4-sensors).

## 1. Layout

```
apps/api/src/
  app.ts             the composition root: builds each module's service, wires the ports from the
                     environment, mounts the routers, then the HTML handler, the 404, the error handler
  server.ts          the long-running server, used locally
  (function entry)   a thin entry for the Vercel function, wrapping the same app
  config/            the environment, validated with Zod; fails fast
  db/                the Prisma client and runInTransaction
  modules/<module>/  one folder per module (§3)
  shared/            the platform: errors, http, validation, the session guard, logging, the media store
```

Only what exists is created: there are no empty folders, and a layer a module does not need is absent. The HTML handler serves the application page for every path outside `/api` ([frontend §3](../frontend/architecture.md#3-rendering)).

## 2. Layers

Inside a module, each layer calls only the one below it. Each layer's files are named for it, so the rule can recognise them: `<module>Routes.ts`, `<module>Controller.ts`, `<module>Service.ts` (or a `service/` folder, §3), and `<module>Repository.ts`. A module's pure rules are in `<module>Rules.ts` and its shared types in `<module>Types.ts`: every layer may import them, and they import only each other and the shared package. Every other file of a module is its `index.ts` or a test. **Enforced:** `lint`, and review.

| Layer | Owns | Never |
|---|---|---|
| **Routes** | The chain for each request: the session guard (on the admin router), then a rate limiter where one applies, then `validate(schema)`, then the controller. A guard refuses before the body is read. | Logic |
| **Controller** | HTTP only: reads the validated input, calls the service, sends the envelope, sets cookies | Business rules; Prisma |
| **Service** | Business rules, mapping to responses, calls to other modules' services, and the transaction when it orchestrates | Importing Prisma or Express |
| **Repository** | Prisma queries on the module's own tables. Each function accepts an optional `tx` | Rules |

**Dependency injection** uses factory functions. The composition root passes a service only its real dependencies: the transaction runner, other modules' services, and ports. A service creates its own repository, and no parameter exists only for tests. **Review only.**

## 3. Modules

- **One module, one capability.** A module owns its tables, and only it writes to them.
- **One public entry.** `index.ts` exports the service factory, the routers, and the public types. It never exports a repository or a mapper.
- **At most two routers:** a public one under `/api/v1/…`, and an admin one under `/api/v1/admin/…` behind the session guard ([security §3](security.md#3-authorization)).
- **The module graph is acyclic.** An operation that spans modules belongs to one module, which calls the others' public services and owns the transaction. **Enforced:** `lint` cycles.
- **Ports only for external infrastructure:** the media store, GitHub's identity, and the clock. A port that only one module needs lives in that module, and the composition root wires every port.
- **The platform knows no domain.** `shared/` holds no concept of projects, categories, or any other capability.
- **Growth.** A service that grows becomes a folder inside its module, with one file per use case. It never becomes a new module.

**Review only**, except where a sensor is named.

## 4. Validation

- **Zod** schemas come from the [shared package](../architecture/shared-package.md). `validate(schema, source)` runs before the controller, on the `body`, `query`, or `params`.
- A failure answers `validation` (422), with field-error **codes** ([API contract §4](../api/api-contract.md#4-field-error-codes)).
- Numbers in a query string are coerced and bounded in the schema.
- User text is NFC-normalised. These are refused:
  - control characters, except line breaks in long text such as a case study;
  - the bidi embeddings and overrides (U+202A–U+202E);
  - the bidi isolates (U+2066–U+2069).

  The direction marks LRM, RLM, and ALM (U+200E, U+200F, U+061C) are allowed, because they fix mixed Arabic and English text ([D6-05](../product/decisions/06-languages-and-urls.md)).

**Enforced:** `test:api` (planned).

## 5. Errors

- Any layer throws an `AppError` of a contract type ([API contract §3](../api/api-contract.md#3-error-types)). One error handler, registered last, shapes the envelope.
- An unknown error is logged and answered as a generic `server` error, never with its details.
- A Prisma unique-constraint violation (`P2002`) becomes `conflict`, with `not_unique` on the field.
- **Adding a domain error code** takes four steps, in this order:
  1. add the code in the shared package;
  2. add its text: in the public catalogues if visitors can see it, otherwise in the dashboard's English;
  3. add its line in [API contract §5](../api/api-contract.md#5-domain-error-codes);
  4. add a test that provokes it.

**Enforced:** `test:api` (planned).

## 6. Data conventions

The entities themselves will be owned by `docs/architecture/data-model.md`, a [deferred document](../README.md#deferred-documents), and the Prisma schema owns the fields. Every model follows these conventions:
- integer ids, auto-incremented; public URLs use a unique slug ([D6-07](../product/decisions/06-languages-and-urls.md));
- table and column names in snake_case, mapped with Prisma `@map`;
- `createdAt` and `updatedAt` stored as `timestamptz`;
- phone numbers stored in E.164 format;
- **bilingual fields come in pairs** (`titleAr`, `titleEn`), and both are required together for bilingual content ([D6-04](../product/decisions/06-languages-and-urls.md)). English-only content has a single field;
- **only projects are soft-deleted**, through `archivedAt` ([D5-04](../product/decisions/05-content-and-publishing.md)). Every other item is deleted outright, after confirmation ([D5-08](../product/decisions/05-content-and-publishing.md));
- indexes are added only for queries that actually run.

Migrations are committed with the schema and never drift from it. Production applies them on deployment ([ADR 0008](../architecture/adr/0008-testing-and-ci-cd.md)). **Enforced:** `db:migrate`, and review.

## 7. Transactions and pure rules

- `runInTransaction`, in `db/`, is the one way to open a transaction. The owning service opens it and passes `tx` to each service it calls. A service called inside a transaction never opens its own.
- **Each pure domain rule** lives in one pure file in its owning module and is computed nowhere else. Examples are whether a project may be featured, and which slug a URL resolves to. A rule both apps compute lives in the [shared package](../architecture/shared-package.md).

**Review only.**

## 8. Environments and ports

- **One composition root** serves both environments. The long-running local server and the online Vercel function differ only in their entry and their ports. **Review only.**
- **The environment is validated once, at start.** If it is invalid, the local server stops, and online every request answers `server` (500). Either way, the log names the variables, never their values. **Enforced:** `test:unit` for the validation and its message; the online answer is planned, when the deployment entry is added.
- **The local server listens on the loopback** (`HOST`, `127.0.0.1` by default), as the local database does. **Review only.**
- **Every provider setting is an environment variable** ([ADR 0003](../architecture/adr/0003-hosting-database-and-media.md)). `.env.example` lists the names, never the values. **Review only.**
- **No work runs after a response is sent:** a function may be frozen as soon as it answers. **Review only.**

## 9. Logging

- pino writes one line per request: the request id, the route, the status, and the duration.
- **The request id** is a UUID the server generates for each request. It appears in the log lines, the `X-Request-Id` header, and the error envelope ([API contract §1](../api/api-contract.md#1-conventions)), so a reported problem can be matched to the log.
- A 4xx response is logged at `warn`, and a 5xx at `error`.
- What is never logged is set out in [security §6](security.md#6-secrets-and-logs).

## 10. Time

Instants are stored as `timestamptz`, in UTC. A rule never calls `new Date()` itself: it receives the time from the clock port, so tests can fix it. Dates are formatted in the web, in the page's language ([localisation §6](../frontend/localisation.md#6-formatting)). **Review only.**
