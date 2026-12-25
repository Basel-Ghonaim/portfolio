import type { ReactNode, Ref } from 'react';

import { whatsAppUrl } from '../contactLinks.ts';
import { FACE } from '../content/media.ts';
import { WhatsAppIcon } from './WhatsAppIcon.tsx';

type WhatsAppLinkProps = {
  /** What the visitor's message says, already written for them. */
  message?: string;
  /** The owner's photo at the bar's tip: who the visitor writes to. */
  hasPhoto?: boolean;
  className?: string;
  ref?: Ref<HTMLAnchorElement>;
  children: ReactNode;
};

/** The page's one button: the keyframe stretched into a bar, which opens a chat with the owner. */
export function WhatsAppLink({
  message,
  hasPhoto = false,
  className = '',
  ref,
  children,
}: WhatsAppLinkProps) {
  return (
    <a
      ref={ref}
      href={whatsAppUrl(message)}
      target="_blank"
      rel="noopener"
      className={`btn ${hasPhoto ? 'faced' : ''} ${className}`}
    >
      {hasPhoto && (
        <i className="photo">
          <img src={FACE} alt="" width={252} height={252} decoding="async" />
        </i>
      )}
      <WhatsAppIcon />
      <span>{children}</span>
    </a>
  );
}
