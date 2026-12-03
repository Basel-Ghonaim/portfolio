// The preferences module's one entry: the device's theme (docs/frontend/design-system/tokens.md).
export { browserPlatform } from './platform.ts';
export type { Platform, StorageChange } from './platform.ts';
export { THEME_CHOICES, currentTheme, setThemeChoice, setupTheme, useTheme } from './theme.ts';
export type { ThemeChoice, ThemeState } from './theme.ts';
