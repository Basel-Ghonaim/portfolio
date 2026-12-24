// The Arabic words more than one part of the dashboard says.
import type { FieldErrorCode } from '@portfolio/shared/core';
import type { Kind } from '@portfolio/shared/works';

import type { Failure } from './client.ts';

export const KIND_NAMES: Record<Kind, string> = {
  editing: 'مونتاج',
  motion: 'موشن جرافيك',
  people: 'شخصيات زي الحقيقية',
  characters: 'شخصيات إلكترونية',
};

export const RETRY = 'جرّب مرة ثانية';
export const SESSION_ENDED = 'انتهت الجلسة. ادخل مرة ثانية.';

/** What happened, and what to do about it. */
export const FAILURE_WORDS: Record<Failure['kind'], string> = {
  offline: 'ما وصلنا للموقع. تأكّد من الإنترنت وجرّب مرة ثانية.',
  signed_out: SESSION_ENDED,
  refused: 'ما انقبل الطلب من هذا العنوان. افتح اللوحة من رابط الموقع الأصلي.',
  missing: 'هذا العمل ما عاد موجود. حدّث الصفحة.',
  changed: 'تغيّرت القائمة من مكان ثاني. حدّث الصفحة.',
  invalid: 'في قيمة ما انقبلت. راجع الحقول وجرّب مرة ثانية.',
  busy: 'وصلت طلبات كثيرة بوقت قصير. استنى دقيقة وجرّب مرة ثانية.',
  unavailable: 'الخدمة متوقفة حاليًا. جرّب بعد شوي.',
  server: 'صار خطأ بالموقع. جرّب بعد شوي.',
};

/** The same, when what failed is sending a file. */
export const UPLOAD_FAILURE_WORDS: Record<Failure['kind'], string> = {
  ...FAILURE_WORDS,
  offline: 'انقطع الاتصال قبل ما يخلص الرفع. تأكّد من الإنترنت وجرّب مرة ثانية.',
  unavailable: 'رفع الملفات غير مجهّز بعد.',
  server: 'ما انرفع الملف. جرّب مرة ثانية، أو اختر ملف ثاني.',
};

export const FIELD_ERROR_WORDS: Record<FieldErrorCode, string> = {
  required: 'هذا الحقل مطلوب.',
  too_long: 'النص أطول من المسموح. اختصره.',
  invalid_format: 'القيمة غير صحيحة. عدّلها وجرّب مرة ثانية.',
  out_of_range: 'القيمة خارج الحد المسموح.',
  invalid_choice: 'اختر واحد من القائمة.',
};
