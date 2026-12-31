import Link from 'next/link';
import Reasons from '@/components/Reasons';
import Enquiry from '@/components/Enquiry';
import StartLink from '@/components/StartLink';
import { Star, Answers, CallUs } from '@/components/Parts';
import { places, questions } from '@/lib/content';

export const metadata = { alternates: { canonical: '/' } };

const street = [
  ['hero-1', 720, 'Civic Centre Towers beside the lagoon in Lagos'],
  ['hero-2', 800, 'Sunlit three-storey house with glass balconies'],
  ['hero-3', 940, 'White house with tall trimmed trees by the door'],
  ['hero-4', 1200, 'White balcony against a clear sky, with palm leaves in front'],
  ['hero-5', 1300, 'Lit stone path leading to a modern front door at dusk'],
];

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <h1>Find the gate that opens for you.</h1>
          <p>Rovela helps you buy, rent, sell or invest in property in Nigeria. Write to us the way you&apos;d tell a friend, and your first reply comes back in seconds.</p>
          <a className="button gold" href="#write">Tell us what you want</a>
        </div>
        <Star />
        <div className="street">
          {street.map(([file, height, alt], i) => (
            <div key={file} className={`gable g${i + 1}`}><img src={`/images/${file}.webp`} width="640" height={height} alt={alt} fetchPriority={i === 4 ? 'high' : undefined} /></div>
          ))}
        </div>
      </section>

      <section className="reasons">
        <h2>What brings you to Rovela?</h2>
        <Reasons />
      </section>

      <section className="places">
        <div className="places-head">
          <h2>A compound, a flat, a plot or a floor of offices.</h2>
          <p>Pick the closest one and we&apos;ll start your message for you. These photos show a style of place. They aren&apos;t current listings.</p>
        </div>
        <ul className="mosaic">
          {places.map((p) => (
            <li key={p.id} className={`m-${p.id}`}><StartLink about={p.id}><img src={p.photo} width={p.w} height={p.h} loading="lazy" alt={p.alt} /><span>{p.name}</span></StartLink></li>
          ))}
        </ul>
      </section>

      <Enquiry />

      <section className="questions">
        <div><h2>Good to know</h2><p className="more"><Link href="/questions">See all questions</Link></p></div>
        <Answers open items={questions.flatMap((g) => g.items).filter((x) => x.home)} />
      </section>

      <CallUs />
    </>
  );
}
