import { useCallback, useEffect, useRef, useState } from 'react';

import type { UploadKind } from '@portfolio/shared/admin';

import type { Failure } from './client.ts';
import { refusalOf, uploadFile, type SentFile } from './uploadFile.ts';
import { useLatestState } from './useLatestState.ts';

/** A file on its way. `preview` is an address of the file on this device. */
export type UploadState =
  | { step: 'idle' }
  | { step: 'sending'; preview: string; progress: number }
  | { step: 'failed'; preview: string; file: File; failure: Failure }
  | { step: 'done'; preview: string; light: boolean };

type UploadEvents = { onDone: (file: SentFile) => void; onSignedOut: () => void };

/** One file field's upload: it starts when a file is chosen, and choosing another replaces it. */
export function useUpload(kind: UploadKind, { onDone, onSignedOut }: UploadEvents) {
  const [state, change, read] = useLatestState<UploadState>(() => ({ step: 'idle' }));
  // Why the last file chosen was not sent at all.
  const [refusal, setRefusal] = useState<string | null>(null);
  const running = useRef<{ control: AbortController; ended: Promise<void> } | null>(null);

  const stop = useCallback(() => {
    running.current?.control.abort();
    running.current = null;
    const current = read();
    if (current.step !== 'idle') URL.revokeObjectURL(current.preview);
  }, [read]);
  useEffect(() => stop, [stop]);

  const send = (file: File) => {
    stop();
    const control = new AbortController();
    const { signal } = control;
    const preview = URL.createObjectURL(file);
    const onProgress = (progress: number) => {
      if (!signal.aborted) change(() => ({ step: 'sending', preview, progress }));
    };
    const finish = async () => {
      const answer = await uploadFile(kind, file, { onProgress, signal });
      if (signal.aborted) return;
      if (answer.ok) {
        change(() => ({ step: 'done', preview, light: answer.data.light }));
        onDone(answer.data);
        return;
      }
      const { failure } = answer;
      change(() => ({ step: 'failed', preview, file, failure }));
      if (failure.kind === 'signed_out') onSignedOut();
    };
    onProgress(0);
    running.current = { control, ended: finish() };
  };

  return {
    state,
    refusal,
    /** The upload's step now, for a task that began before the last draw. */
    step: () => read().step,
    /** Settles when the upload running now ends, however it ends. */
    ended: () => running.current?.ended ?? Promise.resolve(),
    choose: (file: File) => {
      const reason = refusalOf(kind, file);
      setRefusal(reason);
      if (reason === null) send(file);
    },
    retry: () => {
      const current = read();
      if (current.step === 'failed') send(current.file);
    },
    cancel: () => {
      stop();
      setRefusal(null);
      change(() => ({ step: 'idle' }));
    },
  };
}

export type Upload = ReturnType<typeof useUpload>;
