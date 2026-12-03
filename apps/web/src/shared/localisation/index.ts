// The localisation module's one entry (docs/frontend/architecture.md §1): the mechanism, which
// knows no catalogue, and the helpers every language shares (docs/frontend/localisation.md).
export { formatDate, formatNumber, localeOf } from './format.ts';
export { isolate } from './isolate.ts';
export { LanguageBlock, type LanguageBlockElement } from './LanguageBlock.tsx';
export {
  currentCatalogue,
  currentLanguage,
  setupLocalisation,
  useCatalogue,
  useLanguage,
  type LanguageSource,
} from './localisation.ts';
