import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import { KINDS, type Work } from '@portfolio/shared/works';
import { Button, ChevronStartIcon, cn } from '@shared/design-system';
import {
  Alert,
  AlertDescription,
  Field,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@shared/design-system/dashboard';
import { lightOf, wholeOf } from '@shared/works';

import { createWork, updateWork, type Failure } from './client.ts';
import { SaveBar } from './SaveBar.tsx';
import { UploadField } from './UploadField.tsx';
import type { FormRoute } from './useFormRoute.ts';
import { useLatestState } from './useLatestState.ts';
import { useUpload } from './useUpload.ts';
import { WhenField } from './WhenField.tsx';
import { FAILURE_WORDS, KIND_NAMES } from './words.ts';
import {
  changesIn,
  draftOf,
  dropDraft,
  fieldsOf,
  FORM_FIELDS,
  keepDraft,
  keptDraft,
  notesOn,
  problemsFrom,
  problemsIn,
  sameDraft,
  TEXT_LIMITS,
  type Draft,
  type FormField,
  type Problems,
} from './workDraft.ts';

type WorkFormProps = {
  /** The work to edit; none for a new one. */
  work: Work | undefined;
  uploadsReady: boolean;
  route: FormRoute;
  onSaved: (work: Work) => void;
  onSignedOut: () => void;
};

/** `waiting`: the save was asked for, and starts when the uploads end. */
type SaveStep = 'idle' | 'waiting' | 'sending';

/** Adds a work, or edits one. Everything typed is kept in the tab until it is saved or left. */
export function WorkForm({ work, uploadsReady, route, onSaved, onSignedOut }: WorkFormProps) {
  const target = work?.id ?? 'new';
  const [initial] = useState(() => draftOf(work));
  const [kept] = useState(() => keptDraft(target));
  const [draft, changeDraft, readDraft] = useLatestState<Draft>(() => kept ?? initial);
  const [problems, setProblems] = useState<Problems>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [saveStep, setSaveStep] = useState<SaveStep>('idle');
  // The new cover's size in pixels.
  const [coverSize, setCoverSize] = useState<{ width: number; height: number } | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const open = useRef(true);
  // Read through a call: a long save asks again after each wait.
  const isOpen = () => open.current;

  const change = (patch: Partial<Draft>) => {
    changeDraft((current) => ({ ...current, ...patch }));
    const next = readDraft();
    if (sameDraft(next, initial)) dropDraft();
    else keepDraft(target, next);
  };
  const clearProblem = (field: FormField) => {
    setProblems((current) => ({ ...current, [field]: undefined }));
  };
  const edit = (field: FormField, patch: Partial<Draft>) => {
    change(patch);
    clearProblem(field);
  };
  const signedOut = () => {
    keepDraft(target, readDraft());
    onSignedOut();
  };

  const video = useUpload('video', {
    onDone: ({ secure_url: whole, light, width, height }) => {
      const url = light ? lightOf(whole) : whole;
      edit('video', { video: { url, clipUrl: null, width, height } });
    },
    onSignedOut: signedOut,
  });
  const cover = useUpload('cover', {
    onDone: ({ secure_url: coverUrl, width, height }) => {
      setCoverSize({ width, height });
      edit('cover', { coverUrl });
    },
    onSignedOut: signedOut,
  });

  const unsent = [video.state.step, cover.state.step].some(
    (step) => step === 'sending' || step === 'failed',
  );
  const dirty = unsent || !sameDraft(draft, initial);
  const { setDirty } = route;
  useEffect(() => {
    setDirty(dirty);
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [dirty, setDirty]);

  useEffect(() => {
    open.current = true;
    window.scrollTo(0, 0);
    heading.current?.focus();
    return () => {
      open.current = false;
      setDirty(false);
    };
  }, [setDirty]);

  /** Shows the problems, takes the focus to the first, and says whether there was any. */
  const show = (found: Problems) => {
    setProblems(found);
    const first = FORM_FIELDS.find((field) => found[field] !== undefined);
    if (first === undefined) return false;
    const control = form.current?.querySelector<HTMLElement>(`[data-field="${first}"]`);
    control?.scrollIntoView({ block: 'center' });
    control?.focus({ preventScroll: true });
    return true;
  };
  const findProblems = () => problemsIn(readDraft(), { video: video.step(), cover: cover.step() });
  const isSending = () => video.step() === 'sending' || cover.step() === 'sending';

  const showFailure = (reason: Failure) => {
    // Drawn at once: a field that is still disabled cannot take the focus.
    flushSync(() => {
      setSaveStep('idle');
    });
    if (reason.kind === 'signed_out') signedOut();
    else if (reason.kind !== 'invalid' || !show(problemsFrom(reason.fields))) {
      setFailure(FAILURE_WORDS[reason.kind]);
    }
  };

  const save = async () => {
    if (saveStep !== 'idle') return;
    setFailure(null);
    if (show(findProblems())) return;

    setSaveStep('waiting');
    // A file replaced while waiting starts another upload, so the wait is asked again.
    while (isOpen() && isSending()) await Promise.all([video.ended(), cover.ended()]);
    if (!isOpen()) return;
    const fields = fieldsOf(readDraft());
    if (show(findProblems()) || fields === null) {
      setSaveStep('idle');
      return;
    }

    if (work && Object.keys(changesIn(work, fields)).length === 0) {
      dropDraft();
      route.leaveNow();
      return;
    }

    setSaveStep('sending');
    const answer = await (work ? updateWork(work.id, changesIn(work, fields)) : createWork(fields));
    if (answer.ok) {
      onSaved(answer.data);
      if (!isOpen()) return;
      dropDraft();
      route.leaveNow(answer.data.id);
    } else if (isOpen()) {
      showFailure(answer.failure);
    }
  };

  // The video as it was uploaded: its light version may not be made yet.
  const savedVideo = draft.video === null ? undefined : wholeOf(draft.video.url);
  const videoSource = video.state.step === 'idle' ? savedVideo : video.state.preview;
  const coverSource = cover.state.step === 'idle' ? draft.coverUrl : cover.state.preview;
  const notes = cover.state.step === 'sending' ? [] : notesOn(draft, initial, coverSize);

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col gap-6 px-4 pt-4">
      <header className="flex flex-col items-start gap-2">
        <Button type="button" variant="ghost" onClick={route.leave}>
          <ChevronStartIcon aria-hidden />
          رجوع للأعمال
        </Button>
        <h1 ref={heading} tabIndex={-1} className="text-heading-1 outline-none">
          {work ? 'تعديل العمل' : 'عمل جديد'}
        </h1>
      </header>

      {kept !== null && (
        <Alert>
          <AlertDescription>
            رجّعنا ما كتبته قبل. إذا في ملف ما خلص رفعه، اختره مرة ثانية.
          </AlertDescription>
        </Alert>
      )}
      {!uploadsReady && (
        <Alert variant="warning">
          <AlertDescription>
            رفع الملفات غير مجهّز بعد، فما بتقدر تضيف فيديو أو غلاف. تعديل باقي الحقول شغّال.
          </AlertDescription>
        </Alert>
      )}

      <form
        ref={form}
        noValidate
        className="flex flex-1 flex-col gap-6"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        {/* Once the work is being sent, a later change would be lost. */}
        <fieldset disabled={saveStep === 'sending'} className="flex min-w-0 flex-1 flex-col gap-6">
          {/* Side by side, so the words are on a phone's first screen. */}
          <div className="grid grid-cols-2 gap-4">
            <UploadField
              kind="video"
              upload={video}
              ready={uploadsReady}
              filled={videoSource !== undefined}
              error={problems.video}
              onChoose={() => {
                clearProblem('video');
              }}
            >
              <video
                key={videoSource}
                src={videoSource}
                poster={coverSource ?? undefined}
                controls
                playsInline
                preload="metadata"
                aria-label="الفيديو المختار"
                className="max-h-56 max-w-full self-start rounded-lg bg-muted"
              />
            </UploadField>
            <UploadField
              kind="cover"
              upload={cover}
              ready={uploadsReady}
              filled={coverSource !== null}
              error={problems.cover}
              onChoose={() => {
                clearProblem('cover');
              }}
            >
              <img
                src={coverSource ?? undefined}
                alt="الغلاف المختار"
                className="max-h-56 max-w-full self-start rounded-lg bg-muted"
              />
            </UploadField>
          </div>
          {notes.map((note) => (
            <Alert key={note} variant="warning">
              <AlertDescription>{note}</AlertDescription>
            </Alert>
          ))}

          <Field
            label="العنوان"
            labelEnd={<Count text={draft.title} limit={TEXT_LIMITS.title} />}
            error={problems.title}
          >
            <Input
              data-field="title"
              autoComplete="off"
              value={draft.title}
              onChange={(event) => {
                edit('title', { title: event.target.value });
              }}
            />
          </Field>

          <Field
            label="الجهة (اختياري)"
            helper="بتظهر للزوار بس إذا تركت الوصف فاضي."
            labelEnd={<Count text={draft.client} limit={TEXT_LIMITS.client} />}
            error={problems.client}
          >
            <Input
              data-field="client"
              autoComplete="off"
              value={draft.client}
              onChange={(event) => {
                edit('client', { client: event.target.value });
              }}
            />
          </Field>

          <Field label="النوع" error={problems.kind}>
            <Select
              value={draft.kind ?? ''}
              onValueChange={(value) => {
                const kind = KINDS.find((known) => known === value);
                if (kind !== undefined) edit('kind', { kind });
              }}
            >
              <SelectTrigger data-field="kind">
                <SelectValue placeholder="اختر النوع" />
              </SelectTrigger>
              <SelectContent>
                {KINDS.map((kind) => (
                  <SelectItem key={kind} value={kind}>
                    {KIND_NAMES[kind]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field
            label="الوصف (اختياري)"
            labelEnd={<Count text={draft.description} limit={TEXT_LIMITS.description} />}
            error={problems.description}
          >
            <Textarea
              data-field="description"
              value={draft.description}
              onChange={(event) => {
                edit('description', { description: event.target.value });
              }}
            />
          </Field>

          <Field
            label="العنوان بالإنجليزي (اختياري)"
            helper="للصفحة الإنجليزية. إذا تركته فاضي، بيطلع العنوان العربي."
            labelEnd={<Count text={draft.titleEn} limit={TEXT_LIMITS.titleEn} />}
            error={problems.titleEn}
          >
            <Input
              data-field="titleEn"
              dir="ltr"
              lang="en"
              autoComplete="off"
              value={draft.titleEn}
              onChange={(event) => {
                edit('titleEn', { titleEn: event.target.value });
              }}
            />
          </Field>

          <Field
            label="الوصف بالإنجليزي (اختياري)"
            labelEnd={<Count text={draft.descriptionEn} limit={TEXT_LIMITS.descriptionEn} />}
            error={problems.descriptionEn}
          >
            <Textarea
              data-field="descriptionEn"
              dir="ltr"
              lang="en"
              value={draft.descriptionEn}
              onChange={(event) => {
                edit('descriptionEn', { descriptionEn: event.target.value });
              }}
            />
          </Field>

          <WhenField
            when={draft.when}
            showAt={draft.showAt}
            error={problems.showAt}
            onChange={(next) => {
              edit('showAt', next);
            }}
          />

          <Field
            label="ملاحظة إلك (اختياري)"
            helper="بتشوفها إنت بس، هون باللوحة."
            labelEnd={<Count text={draft.note} limit={TEXT_LIMITS.note} />}
            error={problems.note}
          >
            <Input
              data-field="note"
              autoComplete="off"
              value={draft.note}
              onChange={(event) => {
                edit('note', { note: event.target.value });
              }}
            />
          </Field>
        </fieldset>

        <SaveBar
          saving={saveStep !== 'idle'}
          waiting={saveStep === 'waiting' && unsent}
          failure={failure}
          asking={route.asking}
          onStay={route.stay}
          onLeave={() => {
            dropDraft();
            route.leaveNow();
          }}
        />
      </form>
    </main>
  );
}

/** How much of a field's limit is used, shown once the text comes near it. */
function Count({ text, limit }: { text: string; limit: number }) {
  const { length } = text.trim();
  if (length < limit * 0.8) return null;
  return (
    <span
      className={cn('text-caption', length > limit ? 'text-destructive' : 'text-muted-foreground')}
    >
      {length}/{limit}
    </span>
  );
}
