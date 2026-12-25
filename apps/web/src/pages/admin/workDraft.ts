// What the form holds while it is typed: its checks, what it sends, and the copy kept in the tab.
import type { UploadKind } from '@portfolio/shared/admin';
import type { FieldErrorCode } from '@portfolio/shared/core';
import { WORK_LIMITS, type Kind, type Work, type WorkFields } from '@portfolio/shared/works';

import { fromField, toField, whenOf, type When } from './when.ts';
import { FIELD_ERROR_WORDS } from './words.ts';

/** The form open: a new work, or the one with this id. */
export type FormTarget = 'new' | number;

export type Draft = {
  /** A new video has no clip of its own, so the page cuts one from it. */
  video: { url: string; clipUrl: string | null; width: number; height: number } | null;
  coverUrl: string | null;
  title: string;
  client: string;
  kind: Kind | null;
  description: string;
  /** The title and the description on the English page. */
  titleEn: string;
  descriptionEn: string;
  when: When;
  /** The date, as its field holds it. It counts only while `when` is `date`. */
  showAt: string;
  note: string;
};

/** The fields that can be wrong, in the form's order: the first wrong one takes the focus. */
export const FORM_FIELDS = [
  'video',
  'cover',
  'title',
  'client',
  'kind',
  'description',
  'titleEn',
  'descriptionEn',
  'showAt',
  'note',
] as const;

export type FormField = (typeof FORM_FIELDS)[number];

/** The longest each text may be. The English ones are held to the same limits as the Arabic. */
export const TEXT_LIMITS = {
  title: WORK_LIMITS.title,
  client: WORK_LIMITS.client,
  description: WORK_LIMITS.description,
  titleEn: WORK_LIMITS.title,
  descriptionEn: WORK_LIMITS.description,
  note: WORK_LIMITS.note,
} as const;

const TEXTS = ['title', 'client', 'description', 'titleEn', 'descriptionEn', 'note'] as const;

/** What is wrong with each field, in words. */
export type Problems = Partial<Record<FormField, string>>;

const EMPTY: Draft = {
  video: null,
  coverUrl: null,
  title: '',
  client: '',
  kind: null,
  description: '',
  titleEn: '',
  descriptionEn: '',
  when: 'hidden',
  showAt: '',
  note: '',
};

export function draftOf(work: Work | undefined): Draft {
  if (work === undefined) return EMPTY;
  return {
    video: {
      url: work.videoUrl,
      clipUrl: work.clipUrl,
      width: work.width,
      height: work.height,
    },
    coverUrl: work.coverUrl,
    title: work.title,
    client: work.client ?? '',
    kind: work.kind,
    description: work.description ?? '',
    titleEn: work.titleEn ?? '',
    descriptionEn: work.descriptionEn ?? '',
    when: whenOf(work),
    showAt: work.showAt === null ? '' : toField(new Date(work.showAt)),
    note: work.note ?? '',
  };
}

export function sameDraft(a: Draft, b: Draft): boolean {
  return (
    a.video?.url === b.video?.url &&
    a.coverUrl === b.coverUrl &&
    a.kind === b.kind &&
    a.when === b.when &&
    (a.when !== 'date' || a.showAt === b.showAt) &&
    TEXTS.every((field) => a[field] === b[field])
  );
}

/** A cover this much wider or narrower than its video is cropped where a visitor would see it. */
const SAME_SHAPE = 0.03;
/** A row shows each work upright, 9 by 16, and a little wider still looks right there. */
const WIDEST_IN_ROW = 0.6;

type Size = { width: number; height: number };
const shapeOf = ({ width, height }: Size) => width / height;

/** What the owner should look at before saving: nothing here stops a save. */
export function notesOn(draft: Draft, initial: Draft, cover: Size | null): string[] {
  const { video } = draft;
  if (video === null) return [];
  const notes: string[] = [];
  const isNewVideo = video.url !== initial.video?.url;
  if (isNewVideo && initial.coverUrl !== null && draft.coverUrl === initial.coverUrl) {
    notes.push('غيّرت الفيديو، والغلاف لسا تبع الفيديو القديم.');
  }
  if (cover !== null && Math.abs(shapeOf(cover) / shapeOf(video) - 1) > SAME_SHAPE) {
    notes.push('شكل الغلاف غير شكل الفيديو، فممكن ينقصّ من أطرافه.');
  }
  if (isNewVideo && shapeOf(video) > WIDEST_IN_ROW) {
    notes.push('هذا الفيديو مش طولي، فبصف الأعمال بينقصّ من جوانبه. لما ينفتح بيظهر كامل.');
  }
  return notes;
}

/** What stops a save. A file still being sent stops nothing: the save waits for it. */
export function problemsIn(draft: Draft, uploads: Record<UploadKind, string>): Problems {
  const problems: Problems = {};
  if (uploads.video === 'failed') problems.video = 'ما انرفع الفيديو. جرّب مرة ثانية أو ألغِ رفعه.';
  else if (draft.video === null && uploads.video !== 'sending') problems.video = 'اختر الفيديو.';
  if (uploads.cover === 'failed') problems.cover = 'ما انرفع الغلاف. جرّب مرة ثانية أو ألغِ رفعه.';
  else if (draft.coverUrl === null && uploads.cover !== 'sending') problems.cover = 'اختر الغلاف.';
  if (draft.title.trim() === '') problems.title = 'اكتب العنوان.';
  if (draft.kind === null) problems.kind = 'اختر النوع.';
  if (draft.when === 'date') {
    const date = fromField(draft.showAt);
    if (date === null) problems.showAt = 'اختر اليوم والساعة.';
    else if (date.getTime() <= Date.now()) {
      problems.showAt = 'هذا الوقت راح. اختر وقت جاي، أو اختر «هلأ».';
    }
  }
  for (const field of TEXTS) {
    if (draft[field].trim().length > TEXT_LIMITS[field]) {
      problems[field] = `النص أطول من ${String(TEXT_LIMITS[field])} حرف. اختصره.`;
    }
  }
  return problems;
}

/** The draft as the API takes it, or null while a required part is missing. */
export function fieldsOf(draft: Draft): WorkFields | null {
  if (draft.video === null || draft.coverUrl === null || draft.kind === null) return null;
  return {
    title: draft.title.trim(),
    client: draft.client.trim() || null,
    kind: draft.kind,
    description: draft.description.trim() || null,
    titleEn: draft.titleEn.trim() || null,
    descriptionEn: draft.descriptionEn.trim() || null,
    videoUrl: draft.video.url,
    clipUrl: draft.video.clipUrl,
    coverUrl: draft.coverUrl,
    width: draft.video.width,
    height: draft.video.height,
    visible: draft.when === 'now',
    showAt: (draft.when === 'date' && fromField(draft.showAt)?.toISOString()) || null,
    note: draft.note.trim() || null,
  };
}

/** Only what changed, so an edit never sends back a value the owner did not touch. */
export function changesIn(work: Work, fields: WorkFields): Partial<WorkFields> {
  return Object.fromEntries(
    Object.entries(fields).filter(([name, value]) => work[name as keyof WorkFields] !== value),
  );
}

const FIELD_OF: Record<string, FormField> = {
  videoUrl: 'video',
  clipUrl: 'video',
  width: 'video',
  height: 'video',
  coverUrl: 'cover',
  title: 'title',
  client: 'client',
  kind: 'kind',
  description: 'description',
  titleEn: 'titleEn',
  descriptionEn: 'descriptionEn',
  visible: 'showAt',
  showAt: 'showAt',
  note: 'note',
};

/** The server's 422, beside the form's fields. */
export function problemsFrom(errors: Record<string, FieldErrorCode[]>): Problems {
  const problems: Problems = {};
  for (const [name, [code]] of Object.entries(errors)) {
    const field = FIELD_OF[name];
    if (field === undefined || code === undefined) continue;
    problems[field] =
      field === 'video' || field === 'cover'
        ? 'ما انقبل هذا الملف. اختر الملف مرة ثانية.'
        : FIELD_ERROR_WORDS[code];
  }
  return problems;
}

// The draft is kept in the tab, so signing in again or a reload loses nothing typed. A browser that
// refuses storage only loses that.
const DRAFT_KEY = 'admin-draft-4';

type KeptDraft = { target: FormTarget; draft: Draft };

function readKept(): KeptDraft | null {
  try {
    return JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? 'null') as KeptDraft | null;
  } catch {
    return null;
  }
}

export const keptTarget = () => readKept()?.target ?? null;

export function keptDraft(target: FormTarget): Draft | null {
  const kept = readKept();
  return kept?.target === target ? kept.draft : null;
}

export function keepDraft(target: FormTarget, draft: Draft) {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ target, draft } satisfies KeptDraft));
  } catch {
    // Nothing to do: the form itself still holds it.
  }
}

export function dropDraft() {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // Nothing was kept.
  }
}
