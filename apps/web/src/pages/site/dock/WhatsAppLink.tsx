import type { ReactNode, Ref } from 'react';

import { whatsAppUrl } from '../contactLinks.ts';
import { WhatsAppIcon } from './WhatsAppIcon.tsx';

type WhatsAppLinkProps = {
  /** What the visitor's message says, already written for them. */
  message?: string;
  className?: string;
  ref?: Ref<HTMLAnchorElement>;
  children: ReactNode;
};

/** The page's one button: the keyframe stretched into a bar, which opens a chat with the owner. */
export function WhatsAppLink({ message, className = '', ref, children }: WhatsAppLinkProps) {
  return (
    <a
      ref={ref}
      href={whatsAppUrl(message)}
      target="_blank"
      rel="noopener"
      className={`btn ${className}`}
    >
      <WhatsAppIcon />
      <span>{children}</span>
    </a>
  );
}
