# Localisation

This document covers how the interface speaks two languages: Arabic (right to left) and English (left to right). It owns the interface's languages, how a page's language is chosen, the catalogues, formatting, and mixed-direction text. Content written in the dashboard, such as the biography and project titles, is stored in both languages in the database ([D6-03](../product/decisions/06-languages-and-urls.md); [backend §6](../backend/conventions.md#6-data-conventions)), not here.

> A sensor marked *planned* does not exist yet. Its trigger is listed in [harness › Sensors](../development/harness.md#4-sensors).

## 1. Scope

This mechanism covers the **public site's interface text**: navigation, buttons, messages, and the Not Found page. The dashboard is English-only and uses no catalogue (§8).

The mechanism lives in `shared/localisation` and knows no catalogue. The catalogues live in `shared/copy`, which the composition root registers with the mechanism at bootstrap.

## 2. Languages and direction

- There are two languages. `en` (left to right) is the primary language and the fallback ([D1-04](../product/decisions/01-goals-and-audience.md)); `ar` is right to left.
- The list of right-to-left languages is one piece of configuration, not code scattered through components: `RIGHT_TO_LEFT_LANGUAGES`, in the shared package's core.
- Direction always follows the language and is never set separately. `DirectionProvider`, which Radix needs, takes its direction from the language.

## 3. Choosing the language

- **The URL decides.** Each language has its own path prefix, `/en/…` and `/ar/…` ([D6-06](../product/decisions/06-languages-and-urls.md)), and the server sets `lang` and `dir` in the page's HTML ([frontend §3](architecture.md#3-rendering)). The server and the web read a path's language by one rule, `languageOfPath` in the shared package's core.
- **At `/`**, the stored preference opens its language; without one, English opens ([D6-08](../product/decisions/06-languages-and-urls.md)). An explicit language URL always wins over the preference ([D6-09](../product/decisions/06-languages-and-urls.md)).
- **Only the language switcher writes the preference** ([D6-10](../product/decisions/06-languages-and-urls.md)). It opens the same page in the other language, keeping the filter. If that is impossible, it opens the nearest parent page ([D6-11](../product/decisions/06-languages-and-urls.md)).
- The switcher names each language in its own words: «العربية» and «English».

**Enforced:** `test:e2e` (planned; priority test 6).

## 4. Catalogues

- **One catalogue per language.** The English catalogue defines the shape, and the Arabic one is typed against it, so a missing line or a different parameter fails the typecheck. **Enforced:** `typecheck` and a parity test in `test:unit`.
- **No hard-coded interface text.** Every public string is in both catalogues from its first use, and content comes from the dashboard ([D3-05](../product/decisions/03-public-structure.md)). **Review only.**
- **Every code has a line.** Both catalogues hold every error type, every field-error code, and every **visitor-facing** domain code, since the server sends codes, never text ([API contract §1](../api/api-contract.md#1-conventions)). Where any other code's text goes is owned by [backend conventions §5](../backend/conventions.md#5-errors). **Enforced:** `typecheck` (planned).
- **Components hold no text;** they receive it as props. The design-system layer never reads a catalogue.
- **The catalogues are written for this product,** and the owner approves the Arabic. **Review only.**

## 5. Writing a line

- Keys are dot.separated camelCase, grouped by area: `projects.filter.all`, `contact.copyEmail.done`.
- A key holds a whole line, never a fragment. A varying value comes in through a named parameter, never by concatenation. Text never carries markup.

## 6. Formatting

- Dates and numbers use the browser's `Intl` APIs, in the page's language. Arabic uses the locale `ar-u-nu-latn`, never plain `ar`, so digits stay Western (0–9) and the calendar is Gregorian. `formatDate` and `formatNumber` in `shared/localisation` build the formatter with that locale. **Enforced:** `test:unit`.
- Text that depends on a count is avoided where possible. Where it is needed, `Intl.PluralRules` chooses the form, and an Arabic line provides all six: `zero`, `one`, `two`, `few`, `many`, and `other`.

## 7. Mixed direction

- English inside an Arabic page, such as a case study, technology names, or experience, is set as its own block with `lang="en" dir="ltr"`, through one utility, `LanguageBlock` ([D6-05](../product/decisions/06-languages-and-urls.md)). **Enforced:** `test:component`.
- A value inserted into a line, such as a name or a number, is isolated with `isolate`, so it cannot reorder the text around it. **Enforced:** `test:unit`.
- Email addresses, phone numbers, and URLs are always left to right. **Enforced:** `test:component` (planned).

## 8. The dashboard

The dashboard is English-only ([D6-02](../product/decisions/06-languages-and-urls.md)). Its text is written in English directly in its pages and features, with no catalogue. Components still receive their text as props.
