import type { Show } from '../viewer/show.ts';
import { media } from './media.ts';

// The last chapter's two rows. A work that may not be shown yet is not named here: the repository is
// as public as the page.

const CREDIT = 'تصميم إسلام غنيم.';

/** One client's posts. The first few stand for it in the row, and a tap opens them all. */
const project = (key: string, title: string, order: readonly number[], tall = false): Show => ({
  kind: 'set',
  key,
  title,
  line: `${String(order.length)} بوستات`,
  credit: CREDIT,
  images: order.map((number) => media(`${key}${String(number)}.jpg`)),
  tall,
});

/** The social media designs, by project: no two neighbours look alike. */
export const DESIGNS: readonly Show[] = [
  project('cake', 'حلويات وكيك', [3, 2, 5, 6, 4]),
  project('fiber', 'شركة إنترنت', [4, 3, 7, 6, 1, 2, 5, 8]),
  project('kids', 'تعليم أطفال', [3, 1, 7, 5, 2, 4, 6, 8]),
  project('teeth', 'عيادة أسنان', [4, 7, 5, 3, 1, 2, 6, 8]),
  project('build', 'هندسة ومقاولات', [1, 6, 2, 4, 3, 5]),
  project('baklava', 'حلويات شرقية', [4, 1, 7, 2, 3, 5, 6, 8, 9, 10]),
  project('crepe', 'كريب وعصائر', [8, 1, 4, 7, 2, 3, 5, 6, 9, 10]),
  project('estate', 'عقارات', [1, 4, 3, 8, 2, 7, 5, 6, 9], true),
  project('hearing', 'مركز سمع', [3, 8, 1, 4, 2, 5, 6, 7]),
  project('cafe', 'كافيه ومخبز', [3, 1, 2, 6, 4, 5]),
  project('chicken', 'وجبات سريعة', [3, 2, 5, 6]),
  project('school', 'مركز تعليمي', [2, 1, 6, 3, 4, 5, 7, 8]),
];

const cover = (number: number, title: string): Show => ({
  kind: 'image',
  key: `cover${String(number)}`,
  title,
  line: 'غلاف. بداية.',
  src: media(`cover${String(number)}.jpg`),
});

/** The reels' covers. */
export const COVERS: readonly Show[] = [
  cover(1, 'أخبار عاجلة 2'),
  cover(6, 'أرقام بتحكي'),
  cover(7, 'أخبار عاجلة 1'),
  cover(8, 'نتائج بتنحسب'),
];
