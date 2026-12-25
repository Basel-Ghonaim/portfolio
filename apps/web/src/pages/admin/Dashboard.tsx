import { useEffect } from 'react';

import type { Work } from '@portfolio/shared/works';
import {
  Button,
  CircleAlertIcon,
  EmptyState,
  LogOutIcon,
  PlusIcon,
  Skeleton,
} from '@shared/design-system';
import { toast } from '@shared/design-system/dashboard';

import { ComingWorks } from './ComingWorks.tsx';
import { useFormRoute, type FormRoute } from './useFormRoute.ts';
import { useWorks, type Works } from './useWorks.ts';
import { dateWords } from './when.ts';
import { FAILURE_WORDS, RETRY } from './words.ts';
import { WorkForm } from './WorkForm.tsx';
import { editButtonId } from './WorkRow.tsx';
import { WorksList } from './WorksList.tsx';

const ADD_BUTTON_ID = 'add-work';

type DashboardProps = {
  uploadsReady: boolean;
  /** Must keep its identity between draws. */
  onSignedOut: () => void;
  onSignOut: () => void;
};

/** What the signed-in owner sees: the works, or the form in their place. */
export function Dashboard({ uploadsReady, onSignedOut, onSignOut }: DashboardProps) {
  const works = useWorks(onSignedOut);
  const route = useFormRoute();
  const { target } = route;

  if (works.state.status === 'ready' && target !== null) {
    const work = works.state.works.find(({ id }) => id === target);
    if (work !== undefined || target === 'new') {
      return (
        <WorkForm
          key={target}
          work={work}
          uploadsReady={uploadsReady}
          route={route}
          onSaved={(saved) => {
            works.put(saved);
            saySaved(saved);
          }}
          onSignedOut={onSignedOut}
        />
      );
    }
  }

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 pt-4 pb-16">
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-heading-1">لوحة التحكم</h1>
          <div className="-me-3 flex items-center">
            <Button asChild variant="ghost" size="sm">
              <a href="/">شوف الموقع</a>
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={onSignOut}>
              <LogOutIcon aria-hidden />
              تسجيل خروج
            </Button>
          </div>
        </div>
        <Button
          type="button"
          id={ADD_BUTTON_ID}
          variant="main"
          size="lg"
          className="sm:self-start"
          onClick={() => {
            route.open('new');
          }}
        >
          <PlusIcon aria-hidden />
          أضف عمل
        </Button>
        <p className="text-body-sm text-muted-foreground">
          أي تغيير هنا يظهر على الموقع خلال دقيقة تقريبًا.
        </p>
      </header>
      <WorksArea works={works} route={route} />
    </main>
  );
}

function WorksArea({ works, route }: { works: Works; route: FormRoute }) {
  const { state } = works;
  if (state.status === 'loading') return <LoadingRows />;
  if (state.status === 'failed') {
    return (
      <EmptyState
        role="alert"
        icon={<CircleAlertIcon />}
        title="ما قدرنا نحمّل الأعمال"
        description={FAILURE_WORDS[state.failure.kind]}
      >
        <Button type="button" onClick={works.retry}>
          {RETRY}
        </Button>
      </EmptyState>
    );
  }
  return (
    <>
      <FocusOnReturn last={route.last} />
      <ComingWorks works={state.works} onOpen={route.open} />
      <WorksList
        works={state.works}
        moving={works.moving}
        switching={works.switching}
        onMove={(ids) => {
          void works.move(ids);
        }}
        onShow={(id, visible) => {
          void works.show(id, visible);
        }}
        onOpen={route.open}
      />
    </>
  );
}

/** Back from a form, the focus and the screen go to the row it was for, or to the add button. */
function FocusOnReturn({ last }: { last: FormRoute['last'] }) {
  useEffect(() => {
    if (last === null) return;
    const control = document.getElementById(last === 'new' ? ADD_BUTTON_ID : editButtonId(last));
    control?.scrollIntoView({ block: 'center' });
    control?.focus({ preventScroll: true });
  }, [last]);
  return null;
}

function LoadingRows() {
  return (
    <div aria-busy className="flex flex-col gap-3">
      <p role="status" className="sr-only">
        جارٍ تحميل الأعمال
      </p>
      <Skeleton className="h-20" />
      <Skeleton className="h-20" />
      <Skeleton className="h-20" />
    </div>
  );
}

function saySaved({ visible, showAt }: Work) {
  let description = 'هو مخفي عن الزوار لحد ما تظهره.';
  if (visible) description = 'يظهر على الموقع خلال دقيقة تقريبًا.';
  else if (showAt !== null) description = `بينزل لحاله ${dateWords(new Date(showAt))}.`;
  toast.success('انحفظ العمل.', { description });
}
