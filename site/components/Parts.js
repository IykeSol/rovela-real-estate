import { phone } from '@/lib/content';
import Mail from './Mail';
import Apps from './Apps';

export const Star = () => (
  <svg className="star" viewBox="0 0 100 110" aria-hidden="true"><path d="M50 0C55 33 68 48 100 55 68 62 55 77 50 110 45 77 32 62 0 55 32 48 45 33 50 0Z" /></svg>
);

export function PageHead({ title, children, photo, alt }) {
  return (
    <section className={photo ? 'page-head with-photo' : 'page-head'}>
      <div className="page-words"><h1>{title}</h1>{children}</div>
      {photo && <div className="page-photo"><Star /><div className="gable"><img src={photo} width="700" height="1000" alt={alt} fetchPriority="high" /></div></div>}
    </section>
  );
}

export const Answers = ({ items, open }) => (
  <div className="answers">
    {items.map((x, i) => <details key={x.q} open={open && i === 0}><summary>{x.q}</summary><p>{x.a}</p></details>)}
  </div>
);

export const CallUs = () => (
  <section className="contact">
    <img className="contact-photo" src="/images/lagos.webp" width="2000" height="900" loading="lazy" alt="Rooftops of Yaba, Lagos under a wide evening sky" />
    <div className="contact-in">
      <h2>Rather talk? Call or chat.</h2>
      <a className="number" href={phone.link}>{phone.shown}</a>
      <Mail className="mail" />
      <Apps button />
    </div>
  </section>
);
