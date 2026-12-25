import { CV_URLS, EMAIL } from '../contactLinks.ts';
import { CLOSING } from '../content/closing.ts';
import { CONTROLS, MESSAGE_FROM } from '../content/controls.ts';
import { picture } from '../content/media.ts';
import { OPENING } from '../content/opening.ts';
import { useAside } from '../dock/aside.ts';
import { WhatsAppLink } from '../dock/WhatsAppLink.tsx';
import { LANGUAGE, say } from '../language/say.ts';

const CV_URL = CV_URLS[LANGUAGE];

/** The last dot, as large as the screen: the owner's face at its tip, and the way to write to them. */
export function Closing() {
  const title = useAside<HTMLHeadingElement>('on the screen');
  const button = useAside<HTMLAnchorElement>('on the screen');
  return (
    <section id="end" aria-labelledby="end-title" className="end">
      <img
        src={picture('portrait')}
        alt={say(OPENING.name)}
        width={900}
        height={900}
        loading="lazy"
        decoding="async"
        className="portrait"
      />
      <p className="me">
        <b>{say(OPENING.name)}</b>
        {say(CLOSING.me)}
      </p>
      <h2 ref={title} id="end-title">
        {say(CLOSING.dot)}
        <br />
        {say(CLOSING.line)}
      </h2>
      <p className="lead">{say(CLOSING.lead)}</p>
      <WhatsAppLink ref={button} message={MESSAGE_FROM[LANGUAGE]()} className="light">
        {say(CONTROLS.write)}
      </WhatsAppLink>
      <p className="done">{say(CLOSING.done)}</p>
      <nav aria-label={say(CLOSING.links)}>
        {CV_URL !== null && (
          <a href={CV_URL} download>
            {say(CLOSING.cv)}
          </a>
        )}
        <a href={`mailto:${EMAIL}`} dir="ltr">
          {EMAIL}
        </a>
      </nav>
    </section>
  );
}
