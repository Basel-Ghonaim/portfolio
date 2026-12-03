// The core folder's one entry (docs/architecture/shared-package.md).
export {
  DEFAULT_LANGUAGE,
  LANGUAGES,
  RIGHT_TO_LEFT_LANGUAGES,
  directionOf,
  isLanguage,
  languageOfPath,
} from './languages.ts';
export type { Direction, Language } from './languages.ts';
export type { ErrorEnvelope, ErrorType } from './envelope.ts';
