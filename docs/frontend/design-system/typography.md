# Typography

This document owns the portfolio's type: the font family, how it reaches the browser, the layout-shift limit it keeps, the text styles, the per-language font stacks, and the digits. The values live in the typography and font files of the [tokens folder](../../../apps/web/src/shared/design-system/tokens/); this document holds the rules and their reasons. Colours, themes, and the other scales are in [tokens](tokens.md).

## 1. The family

- **One family for both languages: IBM Plex Sans Arabic.** It draws Arabic and Latin in one design, so a line that mixes the two stays consistent.
- **Defined in one place.** The layer declares the font and its stacks. Nothing outside the layer names a font family. **Enforced:** `check:classes`.
- **Installed, not copied.** The font comes from the `@fontsource/ibm-plex-sans-arabic` package, a dependency of the web application, and is served from the site's own origin. Its licence is the SIL Open Font License 1.1, and its licence file stays in the package.
- **A major upgrade is reviewed.** The layer's font file copies each subset's character range from the package's CSS, so a test pins the package's major version, and a new major is a reviewed change. **Enforced:** `test:unit`.

## 2. Delivery

- **Weights 400, 500, and 600.** Subsets **arabic**, **latin**, and **latin-ext**. **woff2 only.** Each face declares its subset's `unicode-range` and uses `font-display: swap`.
- **The layer writes its own faces** instead of importing the package's CSS, which also ships older formats and other subsets that the build would carry for nothing.
- **A page downloads only what it shows:** the subsets its text uses, by `unicode-range`, and the weights its styles use. An English page does not fetch the Arabic subset.
- **No preload yet.** A preload needs the built file name for each language in the server's HTML, and it competes with the cover image on project pages. It is decided on the real public pages, with `lighthouse`.
- **A new weight or subset** adds weight to pages that use it, so it changes the font file and its test in the same pull request, and its pull request states the cost.

**Enforced:** `test:unit` (the faces, weights, subsets, format, and display) and `test:e2e` (what each language's page fetches).

## 3. Layout shift

The font swap keeps the page's cumulative layout shift at or below **0.1** ([D11-01](../../product/decisions/11-quality-and-acceptance.md)). A local font loads before the first paint, so a plain test would never see a swap. The end-to-end test therefore delays every font response until after the first paint, on an English and an Arabic page, and sums the layout shift once the fonts have loaded.

**Enforced:** `test:e2e`; `lighthouse` reports the shift on every pull request, without blocking. The release gate on the defined pages, in both themes, stays [D11-01](../../product/decisions/11-quality-and-acceptance.md)'s.

## 4. Text styles

There are eight text styles, each one utility that sets size, line height, and weight together:

- `display`: the one largest line of a page, such as the Hero's;
- `heading-1`: a page's title;
- `heading-2`: a section's title;
- `heading-3`: a card's or a subsection's title;
- `body`: running text, and the page's default;
- `body-sm`: secondary text, such as metadata;
- `label`: controls, buttons, and field labels;
- `caption`: the smallest notes, such as a date under an image.

Rules:
- **A style is used whole.** Size, line height, and weight are one unit; a screen does not set them apart. Tailwind's default size utilities do not exist ([tokens §6](tokens.md#6-how-tailwind-consumes-the-tokens)), so no other size can be chosen; overriding a style's weight is caught in review only.
- **Line heights are tuned for Arabic,** whose marks above and below the letters need more room. English uses the same line heights until the English pages show that a tighter set reads better.
- **Phone first.** `display` and `heading-1` start at their phone sizes and grow at Tailwind's `md` breakpoint, so the type and the layout change at the same width. Every style must fit a 320 px screen without horizontal scrolling ([D11-04](../../product/decisions/11-quality-and-acceptance.md)).

## 5. Language stacks

- **Each language has its own font stack,** chosen by `:lang()` on every element that declares a `lang`. Today both stacks name the same family; keeping two lets one language take another family later without changing a component.
- **The page's language** is set on `<html>` by the server ([frontend §3](../architecture.md#3-rendering)), so the whole page takes its stack.
- **English inside an Arabic page** is set as its own block through `LanguageBlock`, which gives it `lang` and `dir`, so it takes the English stack and reads left to right ([localisation §7](../localisation.md#7-mixed-direction); [D6-05](../../product/decisions/06-languages-and-urls.md)).

## 6. Digits

Digits are Western (0–9) in both languages. The font draws whatever digits the text holds, so the text itself must hold Western digits: the catalogues are written with them, and dates and numbers come from `formatDate` and `formatNumber` in `shared/localisation`, which format Arabic with the locale `ar-u-nu-latn` ([localisation §6](../localisation.md#6-formatting)). **Enforced:** `test:unit`.
