import type { Work } from '@portfolio/shared/works';
import { Badge, Button, cn, GripVerticalIcon, PencilIcon } from '@shared/design-system';
import { Field, Switch, type SortableItemState } from '@shared/design-system/dashboard';

import { dateWords } from './when.ts';

/** The id of a row's edit button, which takes the focus when its form closes. */
export const editButtonId = (id: number) => `edit-${String(id)}`;

type WorkRowProps = {
  work: Work;
  item: SortableItemState;
  /** The switch waits for the server. */
  switching: boolean;
  onEdit: () => void;
  onShow: (visible: boolean) => void;
};

export function WorkRow({ work, item, switching, onEdit, onShow }: WorkRowProps) {
  const { title, client, coverUrl, visible, showAt } = work;
  return (
    <div
      className={cn(
        'flex items-center gap-1 rounded-lg border border-border bg-card py-2 pe-3',
        (item.lifted || item.dragging) && 'border-ring shadow-floating',
      )}
    >
      <div
        {...item.handleProps}
        aria-label={`رتّب: ${title}`}
        className="flex size-11 shrink-0 cursor-grab touch-manipulation items-center justify-center rounded-md text-muted-foreground select-none focus-visible:outline-2 focus-visible:outline-ring aria-disabled:opacity-50"
      >
        <GripVerticalIcon aria-hidden className="size-5" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-4">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {/* The slot lines the titles up; the cover keeps its own shape inside it. */}
          <div className="flex size-16 shrink-0 items-center justify-center">
            <img
              src={coverUrl}
              alt=""
              loading="lazy"
              className={cn('max-h-full max-w-full rounded-sm', !visible && 'opacity-50')}
            />
          </div>
          <div className="flex min-w-0 flex-1 flex-col items-start">
            <p
              className={cn(
                'line-clamp-2 max-w-full text-label break-words',
                !visible && 'text-muted-foreground',
              )}
            >
              <bdi>{title}</bdi>
            </p>
            {client !== null && (
              <p className="max-w-full truncate text-caption text-muted-foreground">
                <bdi>{client}</bdi>
              </p>
            )}
            {!visible && (
              <Badge className="mt-1" variant={showAt === null ? 'neutral' : 'primary'}>
                {showAt === null ? 'مخفي' : `بينزل ${dateWords(new Date(showAt))}`}
              </Badge>
            )}
          </div>
        </div>
        <div className="flex items-center justify-between gap-4">
          <Field label="ظاهر" orientation="horizontal">
            <Switch
              aria-label={`ظاهر: ${title}`}
              checked={visible}
              aria-disabled={switching}
              onCheckedChange={onShow}
            />
          </Field>
          <Button
            type="button"
            id={editButtonId(work.id)}
            variant="outline"
            aria-label={`عدّل: ${title}`}
            onClick={onEdit}
          >
            <PencilIcon aria-hidden />
            عدّل
          </Button>
        </div>
      </div>
    </div>
  );
}
