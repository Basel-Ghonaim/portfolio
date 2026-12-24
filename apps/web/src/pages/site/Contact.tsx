import { Button, DownloadIcon } from '@shared/design-system';

import { CV_URL, EMAIL } from './contactLinks.ts';

/** The CV and the email. WhatsApp has its own button, which is always on the screen. */
export function Contact() {
  return (
    <footer className="site-end flex flex-col items-start gap-x-8 gap-y-3 border-t pt-8 sm:flex-row sm:items-center">
      <Button asChild variant="outline" size="lg">
        <a href={CV_URL} download>
          <DownloadIcon aria-hidden />
          نزّل الـCV
        </a>
      </Button>
      <a
        href={`mailto:${EMAIL}`}
        dir="ltr"
        className="inline-flex min-h-11 items-center rounded-sm text-body underline decoration-input underline-offset-4 outline-offset-2 outline-ring focus-visible:outline-2"
      >
        {EMAIL}
      </a>
    </footer>
  );
}
