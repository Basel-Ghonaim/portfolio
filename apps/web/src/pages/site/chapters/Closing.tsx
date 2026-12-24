import { CV_URL, EMAIL } from '../contactLinks.ts';
import { media } from '../content/media.ts';
import { useAside } from '../dock/aside.ts';
import { WhatsAppLink } from '../dock/WhatsAppLink.tsx';

/** The last dot, as large as the screen: the owner's face at its tip, and the way to write to them. */
export function Closing() {
  const title = useAside<HTMLHeadingElement>('on the screen');
  const button = useAside<HTMLAnchorElement>('on the screen');
  return (
    <section id="end" aria-labelledby="end-title" className="end">
      <img
        src={media('portrait.jpg')}
        alt="باسل غنيم"
        width={900}
        height={900}
        loading="lazy"
        decoding="async"
        className="portrait"
      />
      <h2 ref={title} id="end-title">
        نقطة،
        <br />
        وأول السطر.
      </h2>
      <p className="lead">احكيلي الفكرة. بكتبها وبرسملك الستوري بورد، والتنفيذ ببدأ بعد موافقتك.</p>
      <WhatsAppLink ref={button} className="light">
        احكيلي على واتساب
      </WhatsAppLink>
      <nav aria-label="روابط">
        <a href={CV_URL} download>
          نزّل السيرة الذاتية
        </a>
        <a href={`mailto:${EMAIL}`} dir="ltr">
          {EMAIL}
        </a>
      </nav>
    </section>
  );
}
