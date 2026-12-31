import Link from 'next/link';
import { PageHead, CallUs } from '@/components/Parts';

export const metadata = { title: 'About us', description: 'Rovela is a real estate agency in Nigeria. Read how we work and what happens when you write to us.', alternates: { canonical: '/about' } };

export default function About() {
  return (
    <>
      <PageHead title="We start by listening." photo="/images/hero-4.webp" alt="White balcony against a clear sky, with palm leaves in front">
        <p>Rovela is a real estate agency in Nigeria. We help people buy, rent, sell and invest in property.</p>
      </PageHead>
      <section className="story">
        <h2>You shouldn&apos;t have to fill in twenty boxes to ask about a flat.</h2>
        <div>
          <p>Most people know what they want long before they know the right words for it. They say &quot;somewhere quiet, not too far from work, with light in the kitchen&quot;. So our form has one large space, and you can write in it the way you talk.</p>
          <p>You get a first reply straight away, so you know your message arrived and what we understood from it. Then an agent takes over.</p>
        </div>
      </section>
      <section className="steps">
        <h2>From your message to the gate</h2>
        <ol>
          <li><h3>You write</h3><p>A sentence is enough. Add the place, the budget or the date if you have them.</p></li>
          <li><h3>We reply on the page</h3><p>The first reply is automatic and shows the details we picked up. You can answer it in the same chat.</p></li>
          <li><h3>An agent contacts you</h3><p>They read your message, ask what is missing and talk through what fits.</p></li>
          <li><h3>You go and see it</h3><p>Look at the place and its papers before you pay for anything.</p></li>
        </ol>
      </section>
      <section className="story">
        <h2>Two things we are careful about</h2>
        <div>
          <p><strong>Prices.</strong> The first reply never guesses one. An agent gives you figures after reading what you need.</p>
          <p><strong>Photos.</strong> The pictures on this website show a style of place. We don&apos;t present them as homes for sale.</p>
          <p className="more"><Link href="/before-you-pay">Read what to check before you pay</Link></p>
        </div>
      </section>
      <CallUs />
    </>
  );
}
