import { createContext, useContext } from 'react';

import type { Show } from './show.ts';

/** Opens the viewer on one of a row's works. Call it inside the tap: iOS allows sound only there. */
export type OpenShow = (list: readonly Show[], at: number) => void;

export const OpenShowContext = createContext<OpenShow>(() => undefined);

export const useOpenShow = () => useContext(OpenShowContext);
