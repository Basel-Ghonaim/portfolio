import { Field, Input } from '@shared/design-system/dashboard';

import { dateWords, firstDate, fromField, toField, type When } from './when.ts';

const CHOICES: { when: When; name: string }[] = [
  { when: 'now', name: 'هلأ' },
  { when: 'date', name: 'بتاريخ' },
  { when: 'hidden', name: 'مخفي' },
];

type WhenFieldProps = {
  when: When;
  /** The date, as its field holds it. */
  showAt: string;
  error: string | undefined;
  onChange: (next: { when: When; showAt: string }) => void;
};

/** When the work shows on the page. A date is asked for only where one is needed. */
export function WhenField({ when, showAt, error, onChange }: WhenFieldProps) {
  const date = fromField(showAt);
  return (
    <div className="flex flex-col gap-3">
      <fieldset className="flex min-w-0 flex-col">
        <legend className="mb-2 text-label">متى يظهر على الموقع؟</legend>
        <div className="grid grid-cols-3 gap-2">
          {CHOICES.map((choice) => (
            <label
              key={choice.when}
              className="relative flex h-11 cursor-pointer items-center justify-center rounded-md border border-border bg-card text-label has-checked:border-transparent has-checked:bg-main-action has-checked:text-main-action-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
            >
              <input
                type="radio"
                name="when"
                className="sr-only"
                checked={when === choice.when}
                onChange={() => {
                  const isFirst = choice.when === 'date' && showAt === '';
                  onChange({ when: choice.when, showAt: isFirst ? firstDate() : showAt });
                }}
              />
              {choice.name}
            </label>
          ))}
        </div>
      </fieldset>
      {when === 'date' && (
        <Field
          label="اليوم والساعة"
          helper={date && `بينزل لحاله ${dateWords(date)}، بتوقيت جهازك.`}
          error={error}
        >
          <Input
            type="datetime-local"
            data-field="showAt"
            min={toField(new Date())}
            value={showAt}
            onChange={(event) => {
              onChange({ when, showAt: event.target.value });
            }}
          />
        </Field>
      )}
    </div>
  );
}
