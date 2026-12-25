import { useId, useRef, type ReactNode } from 'react';

import { UPLOAD_RULES, type UploadKind } from '@portfolio/shared/admin';
import { Button, CircleCheckIcon, RotateCcwIcon, UploadIcon } from '@shared/design-system';
import { Alert, AlertDescription } from '@shared/design-system/dashboard';

import type { Upload, UploadState } from './useUpload.ts';
import { RETRY, UPLOAD_FAILURE_WORDS } from './words.ts';

const WORDS = {
  video: {
    label: 'الفيديو',
    choose: 'اختر الفيديو',
    replace: 'غيّر الفيديو',
    helper: 'ملف MP4، حتى 100 ميغابايت. إذا كان كبير، بيوصل الزوار بنسخة أخف.',
  },
  cover: {
    label: 'الغلاف',
    choose: 'اختر الغلاف',
    replace: 'غيّر الغلاف',
    helper: 'صورة JPG أو PNG أو WebP، حتى 10 ميغابايت.',
  },
} satisfies Record<UploadKind, Record<string, string>>;

type UploadFieldProps = {
  kind: UploadKind;
  upload: Upload;
  /** Whether a file can be sent at all. */
  ready: boolean;
  /** Whether there is a file to show: the one being sent, or the work's own. */
  filled: boolean;
  error: string | undefined;
  onChoose: () => void;
  /** The file, shown. */
  children: ReactNode;
};

/** A file field: the file it holds, the buttons that change it, and how far its upload has come. */
export function UploadField({
  kind,
  upload,
  ready,
  filled,
  error,
  onChoose,
  children,
}: UploadFieldProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const words = WORDS[kind];
  const { state } = upload;
  const problem = upload.refusal ?? error;
  const helperId = `${id}-helper`;
  const errorId = `${id}-error`;

  return (
    <div role="group" aria-labelledby={`${id}-label`} className="flex min-w-0 flex-col gap-2">
      <span id={`${id}-label`} className="text-label">
        {words.label}
      </span>
      {filled && children}
      {state.step === 'sending' && (
        <Progress label={`رفع ${words.label}`} progress={state.progress} />
      )}
      {state.step === 'failed' && (
        <Alert variant="destructive">
          <AlertDescription>{UPLOAD_FAILURE_WORDS[state.failure.kind]}</AlertDescription>
        </Alert>
      )}
      {state.step === 'done' && (
        <p className="flex items-center gap-2 text-body-sm text-muted-foreground">
          <CircleCheckIcon aria-hidden className="size-4 shrink-0 text-success" />
          {state.light ? 'انرفع. رح نجهّز نسخة أخف للزوار خلال دقائق.' : 'انرفع الملف.'}
        </p>
      )}
      {ready && (
        <div className="flex flex-wrap gap-2">
          {state.step === 'failed' && (
            <Button type="button" onClick={upload.retry}>
              <RotateCcwIcon aria-hidden />
              {RETRY}
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            data-field={kind}
            aria-describedby={problem === undefined ? helperId : `${errorId} ${helperId}`}
            onClick={() => {
              input.current?.click();
            }}
          >
            <UploadIcon aria-hidden />
            {filled ? words.replace : words.choose}
          </Button>
          {(state.step === 'sending' || state.step === 'failed') && (
            <Button type="button" variant="ghost" onClick={upload.cancel}>
              ألغِ الرفع
            </Button>
          )}
          <input
            ref={input}
            type="file"
            accept={UPLOAD_RULES[kind].types.join(',')}
            aria-label={words.label}
            className="hidden"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              // Cleared, so choosing the same file again counts as a change.
              event.currentTarget.value = '';
              if (file === undefined) return;
              onChoose();
              upload.choose(file);
            }}
          />
        </div>
      )}
      {ready && (
        <p id={helperId} className="text-caption text-muted-foreground">
          {words.helper}
        </p>
      )}
      {problem !== undefined && (
        <p id={errorId} className="text-caption text-destructive">
          {problem}
        </p>
      )}
      {/* Always in the page, so a screen reader hears each change of it. */}
      <p role="status" className="sr-only">
        {spokenProgress(words.label, state)}
      </p>
    </div>
  );
}

function Progress({ label, progress }: { label: string; progress: number }) {
  const percent = Math.floor(progress * 100);
  return (
    <div className="flex flex-col gap-1">
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-2 overflow-hidden rounded-sm bg-muted"
      >
        <div
          className="h-full bg-spark transition-all"
          style={{ inlineSize: `${String(percent)}%` }}
        />
      </div>
      <p aria-hidden className="text-caption text-muted-foreground">
        {percent < 100 ? `انرفع ${String(percent)}٪` : 'وصل الملف، وباقي تجهيزه.'}
      </p>
    </div>
  );
}

/** Said at each quarter only: every step would talk without a stop. */
function spokenProgress(label: string, state: UploadState): string {
  if (state.step === 'sending') {
    return `${label}: انرفع ${String(Math.floor(state.progress * 4) * 25)}٪`;
  }
  return state.step === 'done' ? `${label}: انرفع الملف.` : '';
}
