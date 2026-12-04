# Tokens and Themes

This document owns the design-system layer's tokens: the tiers, the colour roles and their use, the two themes, contrast, the other scales, and how Tailwind consumes them. The values live only in the CSS of the [tokens folder](../../../apps/web/src/shared/design-system/tokens/); this document holds the rules and their reasons. Type is in [typography](typography.md), and the layer's boundary in [frontend §8](../architecture.md#8-the-design-system-layer).

## 1. Tiers

- **Primitive:** the raw scales: colour ramps, radius, shadow, motion, and layers. The primitive file is the only place a raw value is written.
- **Semantic:** the roles of §2, resolved once per theme. Only the semantic file binds a primitive; everything else uses roles.
- **Component:** a value that belongs to one component, such as a control's height. Only that component binds it, and it arrives in the component's pull request. None exists yet, and the components and icons documents are [deferred](../../README.md#deferred-documents).

Outside the layer, code uses roles only: no primitive has a Tailwind utility (§6), and no file may use `var()` on a primitive or redefine a role or a primitive. **Enforced:** `check:classes`. A primitive's name never equals a Tailwind theme name (`--radius-scale-md`, not `--radius-md`), so a mapping cannot point at itself.

## 2. Colour roles

A role is chosen for its meaning, never its look. It is used as a **fill**, as **text**, or as an **edge** (a border or a ring), and only in the pairs §4 allows.

- **Surfaces:** `background` is the page, `card` a panel of content, `popover` a menu or floating panel, `muted` a quiet ground such as a track. Each is a fill, with its own `-foreground` for text.
- **Text:** `foreground` is the main text; `muted-foreground` is secondary text, on any surface and on `accent` and `hover`.
- **Edges:** `border` divides and outlines. `input` is a field's boundary and `ring` the focus indicator; both must be seen (§4).
- **Actions:** `primary` is the main action, as a fill or as link text, with `primary-hover`; `secondary` is a lesser action. `accent` is the selected tint. `hover` marks a hovered item on a surface, and `hover-on-muted` a control on a muted track, such as the project filter. `destructive` is an action that cannot be undone, as a fill or text; `destructive-subtle` is a quiet error ground. Each fill has its `-foreground`.
- **Status:** `success`, `warning`, and `info` fill badges and alerts, each with `-foreground`, and a quiet `-subtle` ground with `-subtle-foreground`. `success` and `info` may also be text. Colour is never a status's only signal; a word or an icon carries it too ([D11-02](../../product/decisions/11-quality-and-acceptance.md)).
- **Themed tokens:** `elevation-raised`, `elevation-floating`, and `elevation-overlay` are shadows (§5); `card-border` is a card's edge; `skeleton` is a loading block ([D11-08](../../product/decisions/11-quality-and-acceptance.md)); `overlay-scrim` dims the page behind a dialog or the mobile menu.

There are no chart roles, since analytics are viewed in the analytics tool ([D9-03](../../product/decisions/09-analytics-and-privacy.md)), and none for text over a photo until a design needs it. A new role is defined in both themes, with its pairs in the contrast test, in one pull request. **Review only**, except where §4 names a sensor.

## 3. Themes

- **Light and dark,** exported by the layer as `THEMES`. The theme is `data-theme` on `<html>`. Each theme resolves every role and themed token, and sets `color-scheme` so the browser's own controls match. **Enforced:** `test:unit` (the CSS defines exactly `THEMES`, with the same keys in each).
- **The device decides, unless the visitor chose.** A choice made with the theme switcher is remembered locally ([D3-11](../../product/decisions/03-public-structure.md)), through the one storage module ([frontend §5](../architecture.md#5-state)). Choosing `system` removes it.
- **Painted before the first paint** by the inline pre-paint script: the stored choice, else the device. It never touches `lang` or `dir` ([frontend §3](../architecture.md#3-rendering)). **Enforced:** `test:unit` (each case in both directions; agreement with `THEMES` and the storage key) and `test:e2e`.
- **Kept current.** `setupTheme()` from `shared/preferences` repaints when the device changes while the choice is `system`, and when another tab changes the choice. The theme switcher, not built yet, calls `setThemeChoice()` with one of `THEME_CHOICES` (`light`, `dark`, `system`) and reads `useTheme()`, which gives `{ choice, theme }`. Nothing else writes the choice.

## 4. Contrast and visibility

- **WCAG 2.2 AA** ([D11-02](../../product/decisions/11-quality-and-acceptance.md)): text at least **4.5:1** on its ground; a non-text boundary or focus indicator at least **3:1**. Every pair is checked in both themes, and a translucent token is measured over its ground.
- **Fills must be seen.** A hover, a selected tint, or a loading block that cannot be told from its ground is a defect, so these fills have a minimum difference, though WCAG sets none.
- **The allowed pairs are one table,** in the [contrast test](../../../apps/web/src/shared/design-system/tokens/semantic.unit.test.ts). With no component yet, it holds every pair this document allows, except `accent` on `background`, pending the identity. **A component that uses a pair not in the table adds it in the same pull request.**

**Enforced:** `test:unit`. Real contrast, in both themes and directions, is checked by axe in `test:e2e` ([testing §5](../../development/testing.md#5-accessibility)).

## 5. Other scales

- **Radius:** a small scale, `sm` to `xl`.
- **Elevation:** raised, floating, and overlay. In dark, raised has no shadow, as one barely shows on a dark ground; `card-border` draws a card's edge instead. "No shadow" draws nothing rather than being `none`, which would also drop the focus ring that shares the `box-shadow`.
- **Layers:** sticky, overlay, modal, dropdown, toast, from lowest. A dropdown sits above a modal because menus are rendered at the end of `<body>`, and one opened from a dialog must appear over it. Outside the layer, a sticky bar uses `z-sticky`.
- **Motion:** two durations, short and medium, and one easing. Tailwind's transition defaults are bound to them.
- **Reduced motion:** under `prefers-reduced-motion: reduce`, both durations are zero, and a base-layer guard cuts keyframe animations and smooth scrolling. It uses 0.01 ms, not zero, so `animationend` still fires.

**Enforced:** `test:unit` (reduced motion); the rest is review only.

## 6. How Tailwind consumes the tokens

- **One stylesheet entry** in the tokens folder imports Tailwind and the token files; `index.html` links it right after the pre-paint script. Spacing and breakpoints are Tailwind's defaults, and Tailwind adds no JavaScript.
- **Tailwind's defaults are reset** wherever they would bypass the tokens (colour, type, radius, shadow, blur, motion), so `bg-blue-500`, `font-serif`, and `ease-in` do not exist. **Enforced:** `test:unit`. `@theme inline` then maps the tokens: `bg-card`, `rounded-md`, `text-body`. `inline` makes each utility resolve against the theme of the element it sits in.
- **Outside the layer, no value bypasses the tokens:** no arbitrary value (`text-[13px]`, `bg-(--card)`), no raw colour, no raw font family. An arbitrary variant, such as `data-[state=open]:`, is allowed, since it chooses when a utility applies. A value no token covers is added to the layer. **Enforced:** `check:classes`; the choice of role, review only.

## 7. Temporary values

- **Every colour primitive is temporary:** starting values that keep the structure working and tested. The portfolio's own colour identity, approved by the owner, replaces them before launch.
- **The identity changes primitives, not roles.** The semantic mapping and the names stay; the `brand-*` ramp, which resolves `accent`, has a neutral name for this reason.
- **The contrast test holds every new value** to §4, so an identity that fails a pair in the table is caught before merge. **Enforced:** `test:unit`.
