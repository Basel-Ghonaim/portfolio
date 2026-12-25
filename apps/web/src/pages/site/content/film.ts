import type { Words } from '../language/languages.ts';

// The film of the first chapter, whose approved storyboard is its timeline.

export type Scene = {
  /** When it starts, in seconds. */
  at: number;
  title: Words;
  /** The director's note. */
  note: Words;
  picture: string;
};

export type Film = {
  title: Words;
  about: Words;
  video: string;
  poster: string;
  /** Its length, in seconds. */
  length: number;
  scenes: readonly Scene[];
};

export const FILM_CONTROLS = {
  mute: { ar: 'اكتم الصوت', en: 'Mute' },
  unmute: { ar: 'شغّل الصوت', en: 'Turn on the sound' },
  storyboard: { ar: 'الستوري بورد', en: 'The storyboard' },
} satisfies Record<string, Words>;

/** None until the client of the film agrees to it: the chapter then opens with its words alone. */
export const FILM = null as Film | null;
