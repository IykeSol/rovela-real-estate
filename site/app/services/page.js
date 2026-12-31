import StartLink from '@/components/StartLink';
import { PageHead, CallUs } from '@/components/Parts';
import { services } from '@/lib/content';

export const metadata = { title: 'Services', description: 'Buying, renting, selling and investing in property in Nigeria with Rovela.', alternates: { canonical: '/services' } };

export default function Services() {
  return (
    <>
      <PageHead title="Buy, rent, sell or invest." photo="/images/hero-3.webp" alt="White house with tall trimmed trees by the door">
        <p>Tell us which one you need. If you aren&apos;t sure yet, write to us anyway and an agent will help you decide.</p>
      </PageHead>
      <div className="services">
        {services.map((s) => (
          <section key={s.id} id={s.id} className="service">
            <div className="gable"><img src={s.photo} width="1000" height="1150" loading="lazy" alt={s.alt} /></div>
            <div>
              <h2>{s.name}</h2>
              <p className="lead">{s.long}</p>
              <h3>What helps us help you</h3>
              <ul>{s.tell.map((t) => <li key={t}>{t}</li>)}</ul>
              <StartLink className="button leaf" about={s.id}>{s.button}</StartLink>
            </div>
          </section>
        ))}
      </div>
      <CallUs />
    </>
  );
}
