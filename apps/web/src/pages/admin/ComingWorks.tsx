import type { Work } from '@portfolio/shared/works';
import { Badge } from '@shared/design-system';

import { dateWords } from './when.ts';
import type { FormTarget } from './workDraft.ts';
import { KIND_NAMES } from './words.ts';

type ComingWorksProps = { works: Work[]; onOpen: (target: FormTarget) => void };

/**
 * The hidden works that wait for something: a date, the nearest first, then those with only a note. Each
 * stands in its own kind below as well, where it takes its place among the others.
 */
export function ComingWorks({ works, onOpen }: ComingWorksProps) {
  const hidden = works.filter((work) => !work.visible);
  const dated = hidden
    .flatMap((work) => (work.showAt === null ? [] : [{ work, date: new Date(work.showAt) }]))
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  const waiting = hidden
    .filter((work) => work.showAt === null && work.note !== null)
    .map((work) => ({ work, date: null }));
  const coming = [...dated, ...waiting];
  if (coming.length === 0) return null;

  return (
    <section aria-label="جاي بالطريق" className="flex flex-col gap-3">
      <h2 className="text-heading-3">جاي بالطريق</h2>
      <ul className="flex flex-col gap-2">
        {coming.map(({ work, date }) => (
          <li key={work.id}>
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-lg border border-border bg-card px-3 py-2 text-start hover:bg-hover focus-visible:outline-2 focus-visible:outline-ring"
              onClick={() => {
                onOpen(work.id);
              }}
            >
              <span className="flex size-16 shrink-0 items-center justify-center">
                <img
                  src={work.coverUrl}
                  alt=""
                  loading="lazy"
                  className="max-h-full max-w-full rounded-sm"
                />
              </span>
              <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
                <span className="line-clamp-2 max-w-full text-label break-words">
                  <bdi>{work.title}</bdi>
                </span>
                <span className="text-caption text-muted-foreground">{KIND_NAMES[work.kind]}</span>
                {date === null ? (
                  <Badge>بدون تاريخ</Badge>
                ) : (
                  <Badge variant="primary">{dateWords(date)}</Badge>
                )}
                {work.note !== null && (
                  <span className="line-clamp-2 max-w-full text-caption break-words text-muted-foreground">
                    <bdi>{work.note}</bdi>
                  </span>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
