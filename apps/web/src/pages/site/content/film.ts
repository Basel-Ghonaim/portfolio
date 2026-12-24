// The film of the first chapter, whose approved storyboard is its timeline.

export type Scene = {
  /** When it starts, in seconds. */
  at: number;
  title: string;
  /** The director's note. */
  note: string;
  picture: string;
};

export type Film = {
  title: string;
  about: string;
  video: string;
  poster: string;
  /** Its length, in seconds. */
  length: number;
  scenes: readonly Scene[];
};

/** None until the client of the film agrees to it: the chapter then opens with its words alone. */
export const FILM = null as Film | null;
