import { Button, cn } from '@shared/design-system';
import { Alert, AlertDescription } from '@shared/design-system/dashboard';

type SaveBarProps = {
  saving: boolean;
  /** The save waits for an upload to end. */
  waiting: boolean;
  /** Why the last save failed, in words. */
  failure: string | null;
  /** The form was asked to close with unsaved changes. */
  asking: boolean;
  onStay: () => void;
  onLeave: () => void;
};

/** The bar at the bottom of the form, always on the screen: the save, and what it has to say. */
export function SaveBar({ saving, waiting, failure, asking, onStay, onLeave }: SaveBarProps) {
  return (
    <div className="sticky bottom-0 z-sticky -mx-4 flex flex-col gap-3 border-t border-border bg-background p-4">
      {failure !== null && (
        <Alert variant="destructive">
          <AlertDescription>{failure}</AlertDescription>
        </Alert>
      )}
      {asking ? (
        <>
          <p role="alert" className="text-body">
            عندك تغييرات ما انحفظت.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" autoFocus onClick={onStay}>
              كمّل التعديل
            </Button>
            <Button type="button" variant="outline" onClick={onLeave}>
              اطلع بدون حفظ
            </Button>
          </div>
        </>
      ) : (
        <div className="flex flex-col">
          {/* Always in the page, so a screen reader hears it change. */}
          <p role="status" className={cn('text-body-sm text-muted-foreground', waiting && 'pb-3')}>
            {waiting && 'الرفع لسا شغّال. رح ينحفظ العمل لوحده أول ما يخلص، فخلّي الصفحة مفتوحة.'}
          </p>
          <Button type="submit" variant="main" size="lg" loading={saving}>
            احفظ
          </Button>
        </div>
      )}
    </div>
  );
}
