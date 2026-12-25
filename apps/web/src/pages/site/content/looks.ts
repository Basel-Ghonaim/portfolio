import type { Words } from '../language/languages.ts';
import { say } from '../language/say.ts';
import type { Show } from '../viewer/show.ts';
import { picture, type PictureName } from './media.ts';

// The last chapter's two rows. A work that may not be shown yet is not named here: the repository is
// as public as the page.

/** One client's posts. The first few stand for it in the row, and a tap opens them all. */
const project = (title: Words, pictures: readonly PictureName[], tall = false): Show => ({
  kind: 'set',
  key: title.en,
  title: say(title),
  line: `${String(pictures.length)} ${say({ ar: 'بوستات', en: 'posts' })}`,
  images: pictures.map(picture),
  tall,
});

/** The social media designs, by project: no two neighbours look alike. */
export const DESIGNS: readonly Show[] = [
  project({ ar: 'حلويات وكيك', en: 'Sweets & cakes' }, [
    'cake3',
    'cake2',
    'cake5',
    'cake6',
    'cake4',
  ]),
  project({ ar: 'شركة إنترنت', en: 'Internet company' }, [
    'fiber4',
    'fiber3',
    'fiber7',
    'fiber6',
    'fiber1',
    'fiber2',
    'fiber5',
    'fiber8',
  ]),
  project({ ar: 'تعليم أطفال', en: "Children's education" }, [
    'kids3',
    'kids1',
    'kids7',
    'kids5',
    'kids2',
    'kids4',
    'kids6',
    'kids8',
  ]),
  project({ ar: 'عيادة أسنان', en: 'Dental clinic' }, [
    'teeth4',
    'teeth7',
    'teeth5',
    'teeth3',
    'teeth1',
    'teeth2',
    'teeth6',
    'teeth8',
  ]),
  project({ ar: 'هندسة ومقاولات', en: 'Engineering & contracting' }, [
    'build1',
    'build6',
    'build2',
    'build4',
    'build3',
    'build5',
  ]),
  project({ ar: 'حلويات شرقية', en: 'Middle Eastern sweets' }, [
    'baklava4',
    'baklava1',
    'baklava7',
    'baklava2',
    'baklava3',
    'baklava5',
    'baklava6',
    'baklava8',
    'baklava9',
    'baklava10',
  ]),
  project({ ar: 'كريب وعصائر', en: 'Crepes & juices' }, [
    'crepe8',
    'crepe1',
    'crepe4',
    'crepe7',
    'crepe2',
    'crepe3',
    'crepe5',
    'crepe6',
    'crepe9',
    'crepe10',
  ]),
  project(
    { ar: 'عقارات', en: 'Real estate' },
    [
      'estate1',
      'estate4',
      'estate3',
      'estate8',
      'estate2',
      'estate7',
      'estate5',
      'estate6',
      'estate9',
    ],
    true,
  ),
  project({ ar: 'مركز سمع', en: 'Hearing center' }, [
    'hearing3',
    'hearing8',
    'hearing1',
    'hearing4',
    'hearing2',
    'hearing5',
    'hearing6',
    'hearing7',
  ]),
  project({ ar: 'كافيه ومخبز', en: 'Cafe & bakery' }, [
    'cafe3',
    'cafe1',
    'cafe2',
    'cafe6',
    'cafe4',
    'cafe5',
  ]),
  project({ ar: 'وجبات سريعة', en: 'Fast food' }, ['chicken3', 'chicken2', 'chicken5', 'chicken6']),
  project({ ar: 'مركز تعليمي', en: 'Learning center' }, [
    'school2',
    'school1',
    'school6',
    'school3',
    'school4',
    'school5',
    'school7',
    'school8',
  ]),
];

const cover = (name: PictureName, title: Words): Show => ({
  kind: 'image',
  key: name,
  title: say(title),
  line: say({ ar: 'غلاف. بداية.', en: 'Cover. Bidaya.' }),
  src: picture(name),
});

/** The reels' covers. */
export const COVERS: readonly Show[] = [
  cover('cover1', { ar: 'أخبار عاجلة 2', en: 'Breaking news 2' }),
  cover('cover6', { ar: 'أرقام بتحكي', en: 'Numbers that talk' }),
  cover('cover7', { ar: 'أخبار عاجلة 1', en: 'Breaking news 1' }),
  cover('cover8', { ar: 'نتائج بتنحسب', en: 'Results that count' }),
];
