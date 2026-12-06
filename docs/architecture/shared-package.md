# The Shared Package

This document covers how `packages/shared` is structured and what belongs in it. The package is the contract between the web and the API, written in code. The payloads themselves are listed in the [API contract](../api/api-contract.md), and why the package exists is in [ADR 0001](adr/0001-core-stack-and-monorepo.md).

> A sensor marked *planned* does not exist yet. Its trigger is listed in [harness › Sensors](../development/harness.md#4-sensors).

## 1. Purpose

Every request body and every response the web uses is defined once, here, and both apps import it. The API validates requests with these schemas, and they type the web's calls and the dashboard's forms.

## 2. Structure

```
packages/shared/src/
  core/          the foundation: error and field-error codes, the envelope's types, languages
  <capability>/  one folder per backend module that has a contract (for example, projects)
```

## 3. Rules

| Rule | Why |
|---|---|
| **1. One folder per backend module** that has a contract, named after the module. | A fact is found by its capability's name, the same in the API, the web, and here. |
| **2. One shape per folder.** `index.ts` is the folder's only entry. `requests.ts` holds the Zod schemas and their inferred types, and `responses.ts` holds types. A rule both sides compute gets its own file, named after it. A file that would be empty is absent. | Every capability has the same predictable shape. |
| **3. Imports.** `core` imports nothing but `zod`. A capability imports `core` and, where it needs to, another capability's `index.ts`. There are no cycles. **Enforced:** `lint`. | The package stays untangled as it grows. |
| **4. Subpath imports.** Consumers import by capability path (the package name followed by `/projects`). There is no root barrel, and the package's `exports` block deep paths. **Enforced:** package `exports`. | An import says where a fact lives, and the public site never pulls in the dashboard's schemas. |
| **5. Only what crosses the wire**, or a rule both sides must compute. Never a type used only by the web, and never a database type. **Review only.** | The package stays small and means one thing. |
| **6. Requests are Zod schemas; responses are types only**, with no runtime validation on the web. | Validation happens where data enters the server. |
| **7. Names.** A schema and its type are named like `createProjectSchema` and `CreateProjectRequest`. A response is named for its resource (`ProjectSummary`), never with a `Dto` suffix. | Names stay predictable ([naming](../development/engineering-principles.md#9-naming)). |

## 4. Rules both sides compute

- **Bilingual completeness** ([D5-10](../product/decisions/05-content-and-publishing.md), [D6-04](../product/decisions/06-languages-and-urls.md)) decides which fields of an item are bilingual and which of them are missing. It is one function, so the dashboard's list of missing fields and the server's refusal always agree.
- **Field-error codes:** the mapping from Zod's issues to the codes of [API contract §4](../api/api-contract.md#4-field-error-codes) lives in `core`. The dashboard's forms and the server therefore name a failed rule the same way.
- **Domain error codes** form one list in `core`, which both apps read.
- **A page's language from its path:** `languageOfPath` in `core`, so the server that sets `lang` and `dir` and the web that renders the page read the same language ([localisation §3](../frontend/localisation.md#3-choosing-the-language)).

## 5. Adding a capability

1. Check that its facts cross the wire (rule 5).
2. Create `src/<module>/` with the files rule 2 calls for.
3. Import only what rule 3 allows.
4. Import it from the apps by its subpath (rule 4).
