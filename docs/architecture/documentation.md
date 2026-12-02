# Documentation Rules

These are the rules every document in this repository follows: where each kind of fact lives, how records change, how a document is written, and when documents are updated. The [documentation map](../README.md) lists the documents themselves. The rules for the agents' runbooks (skills) are in [harness §8](../development/harness.md#8-keeping-the-harness-coherent).

> A sensor marked *planned* does not exist yet. Its trigger is listed in [harness › Sensors](../development/harness.md#4-sensors).

## 1. One home per fact

- **Every fact has one home**, and every other document links to it. If you would copy more than a sentence, link instead. **Review only.**
- `CLAUDE.md` summarizes and links. It never holds detail that a document owns.
- Two kinds of repetition are allowed, and neither makes a second home:
  - records repeat facts as of their date ([§3](#3-records));
  - a rule document may restate, briefly and with a link, a rule that an ADR decided. The ADR keeps the decision and its reasons, and wins if the two differ.

## 2. Who owns what

| Fact | Home |
|---|---|
| What the product does and why; the release scope | The [product decisions](../product/decisions/README.md) and the [PRD](../product/PRD.md) |
| A term, in English and Arabic | The [glossary](../product/glossary.md) |
| A technical decision that meets the ADR threshold ([§7](#7-when-documents-change)) | An [ADR](adr/README.md) |
| How the parts fit together | The [system overview](system-overview.md) |
| The web–API contract in code | The [shared package](shared-package.md) |
| An endpoint, an error code, the envelope | The [API contract](../api/api-contract.md) |
| A rule every backend module follows; the data conventions | The [backend conventions](../backend/conventions.md) |
| A rule whose reason is security | [Security](../backend/security.md) |
| A web zone, a page group, a rendering or state rule | The [frontend architecture](../frontend/architecture.md) |
| Interface languages, catalogues, formatting | [Localisation](../frontend/localisation.md) |
| A code-design rule or a name | The [engineering principles](../development/engineering-principles.md) |
| Where a behaviour is tested | [Testing](../development/testing.md) |
| A sensor, its status, a hook | The [harness](../development/harness.md) |
| Roles, Git, pull requests, the Definition of Done | The [workflow](../development/workflow.md) |
| An entity, a relation, a constraint | The data model, a [deferred document](../README.md#deferred-documents) |

## 3. Records

The PRD, the product decisions, and the ADRs are records: each states what was decided, at a date.

- **Product decisions outrank the PRD.** When the two differ, the PRD is corrected ([decisions](../product/decisions/README.md)).
- **An accepted ADR is never edited to change its decision.** A new ADR supersedes it ([ADR index](adr/README.md)).
- Besides those corrections, a record's only edit is repointing a link whose target moved.

**Review only.**

## 4. Writing a document

- **English** in every file, in UTF-8 without BOM, with LF line endings. **Enforced:** `.gitattributes` for line endings (planned); everything else is review only.
- **Glossary terms** in code, copy, and documents ([glossary](../product/glossary.md)). **Review only.**
- **A short opening.** Every document except `CLAUDE.md`, `README.md`, and the records opens with a summary of two or three sentences saying what it owns. A reader can then tell whether the document is relevant without reading further.
- **Rules and intent, not inventories.** A rule keeps at most one short example. A code reference names a folder or an entry point, never a list of files.
- **Size.** `CLAUDE.md` stays near 100 lines. Every other document aims at 8 KB or less, and a larger one says why in its pull request. **Review only.**

## 5. Truth

- **Claim only what is true.** Nothing is described as built before it is. A rule that is not built yet is written as a rule to build against, and a sensor that does not exist yet is marked *planned*. **Review only.**
- **Code is the source of truth** for what the system does, once the code exists. Documents hold the rules, the intent, and the why. When the two disagree, fix the document if it is in your task's scope, and otherwise report it.
- **Every non-negotiable rule names its enforcement**: a sensor with its status, or *review only* ([harness §6](../development/harness.md#6-rules-for-sensors)).

## 6. A public repository

The repository is public. Its files never contain:
- a local path, or a link to one, outside the repository, such as a folder on a local machine. External links stay allowed ([§8](#8-links));
- an identifier that exists only in private notes, such as a task code or a private decision ID.

Product decision IDs (such as `D4-01`), ADRs, PRD sections, and glossary terms may be cited and linked. Private task material is mentioned only as "a private workspace holds task plans and reports".

Records accepted before this rule keep the private IDs they cite and are not edited for it ([§3](#3-records)); new files never add such IDs. **Review only.**

## 7. When documents change

A change updates the document that owns its facts **in the same pull request**:

| Change | Update |
|---|---|
| An endpoint, a payload, or an error code | The [API contract](../api/api-contract.md) |
| A database model or relation | The data model (deferred) |
| A shared mechanism, such as sessions, localisation, errors, or the design-system layer | Its owning document |
| A rule, a sensor, or a hook | Its owning document and the [harness](../development/harness.md) |
| A decision that meets the ADR threshold | A new ADR |

**Deferred documents.** A document that would describe something not built yet is listed in the [map](../README.md#deferred-documents) with its trigger. The pull request that meets the trigger writes the document and removes the row.

**The ADR threshold.** An ADR is written when a decision has all of these: long-term impact, being hard to reverse, effect on several parts, and a real choice between alternatives. It is not written when a document naturally owns the decision. The format is Context · Decision · Alternatives rejected · Consequences, numbered and listed in the [ADR index](adr/README.md).

**Review only**, as part of the [Definition of Done](../development/workflow.md#6-definition-of-done).

## 8. Links

- **Links are relative and resolve.** A link points at the heading where the fact sits. **Enforced:** `check:links` (planned); until it exists, links are checked by hand before each stop.
- **A move updates every link** to the moved text in the same pull request.
- External links are allowed, but they are not checked.

## 9. Not adopted

- **Capability documents** (one document per feature) are not adopted in the first release. A capability's rules live in the documents above.
- **Document classes and version numbers** are not used, and the rule documents carry no "last updated" line. The opening summary says what a document is, and Git holds its history.
- **Plans and findings** do not live in the repository. A private workspace holds task plans and reports.
- **A "built" list** is not kept. The code shows what is built, and the [README](../../README.md) presents the product as designed.
