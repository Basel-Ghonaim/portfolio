import { TOP } from '../dock/Dock.tsx';
import { NameMap } from '../name/NameMap.tsx';

/** The first screen: the name, whose five dots are the page's five trades. */
export function Opening() {
  return (
    <section id={TOP} aria-label="باسل غنيم" className="open">
      <div className="top">
        <span>محرر فيديو ومصمم موشن</span>
        <span>غزة، فلسطين</span>
      </div>
      <NameMap />
      <div className="words">
        <h1>
          <span className="sr-only">باسل غنيم. </span>
          خمس نقاط بالاسم، وخمس شغلات بإيد وحدة.
        </h1>
        <p className="lead">من الفكرة إلى فيديو جاهز للنشر، في مكان واحد.</p>
      </div>
    </section>
  );
}
