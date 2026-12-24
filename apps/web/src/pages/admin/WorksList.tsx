import { KINDS, type Kind, type Work } from '@portfolio/shared/works';
import { Sortable, type SortableWords } from '@shared/design-system/dashboard';

import type { FormTarget } from './workDraft.ts';
import { KIND_NAMES } from './words.ts';
import { WorkRow } from './WorkRow.tsx';

const SORTABLE_WORDS: SortableWords = {
  roleDescription: 'عمل قابل للترتيب',
  instructions:
    'اضغط المسافة لترفع العمل، وحرّكه بالسهم لفوق أو لتحت، واضغط المسافة مرة ثانية لتثبّته. زر Escape يرجّعه لمكانه.',
  lifted: ({ name, position, count }) =>
    `ارتفع ${name}. مكانه ${String(position)} من ${String(count)}.`,
  moved: ({ name, position, count }) =>
    `${name}: صار مكانه ${String(position)} من ${String(count)}.`,
  dropped: ({ name, position, count }) =>
    `ثبت ${name} بالمكان ${String(position)} من ${String(count)}.`,
  cancelled: ({ name, position }) => `رجع ${name} لمكانه ${String(position)}.`,
  held: () => 'الترتيب السابق لسا عم ينحفظ. جرّب بعد لحظة.',
};

type WorksListProps = {
  works: Work[];
  /** A move is being saved, so another waits. */
  moving: boolean;
  /** The works whose switch waits for the server. */
  switching: readonly number[];
  onMove: (ids: number[]) => void;
  onShow: (id: number, visible: boolean) => void;
  onOpen: (target: FormTarget) => void;
};

/** The works by kind, in the order visitors see them. A work moves within its own kind. */
export function WorksList({ works, moving, switching, onMove, onShow, onOpen }: WorksListProps) {
  const byId = new Map(works.map((work) => [work.id, work]));
  const idsIn = (kind: Kind) => works.filter((work) => work.kind === kind).map((work) => work.id);

  return KINDS.map((kind) => {
    const ids = idsIn(kind);
    const name = KIND_NAMES[kind];
    return (
      <section key={kind} aria-label={name} className="flex flex-col gap-3">
        <h2 className="text-heading-3">{name}</h2>
        {ids.length === 0 ? (
          <p className="text-body-sm text-muted-foreground">ما في أعمال من هذا النوع بعد.</p>
        ) : (
          <Sortable
            items={ids}
            layout="list"
            label={`أعمال ${name}`}
            words={SORTABLE_WORDS}
            nameOf={(id) => byId.get(id)?.title ?? ''}
            disabled={moving}
            onMove={(next) => {
              onMove(KINDS.flatMap((other) => (other === kind ? next : idsIn(other))));
            }}
            renderItem={(id, item) => {
              const work = byId.get(id);
              return (
                work && (
                  <WorkRow
                    work={work}
                    item={item}
                    switching={switching.includes(id)}
                    onEdit={() => {
                      onOpen(id);
                    }}
                    onShow={(visible) => {
                      onShow(id, visible);
                    }}
                  />
                )
              );
            }}
          />
        )}
      </section>
    );
  });
}
