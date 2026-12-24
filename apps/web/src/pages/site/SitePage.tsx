import { Contact } from './Contact.tsx';
import { Opening } from './opening/Opening.tsx';
import { Services } from './Services.tsx';
import { WhatsAppButton } from './WhatsAppButton.tsx';
import { Works } from './works/Works.tsx';

import './site.css';

/** The public page: what the owner does, shown on one video, then the works, the services, and the contact. */
export function SitePage() {
  return (
    <div className="site-page mx-auto max-w-6xl">
      <header className="flex h-12 items-center justify-between gap-4 lg:h-20">
        <p className="text-heading-3">باسل غنيم</p>
        <p className="text-body-sm text-muted-foreground">محرر فيديو ومصمم موشن</p>
      </header>
      <main>
        <Opening />
        <Works />
        <Services />
      </main>
      <Contact />
      <WhatsAppButton />
    </div>
  );
}
