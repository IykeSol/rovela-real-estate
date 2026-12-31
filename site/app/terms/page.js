import Link from 'next/link';
import { PageHead } from '@/components/Parts';

export const metadata = { title: 'Terms', description: 'The terms for using the Rovela website.', alternates: { canonical: '/terms' } };

export default function Terms() {
  return (
    <>
      <PageHead title="Using this website" />
      <div className="legal">
        <h2>What the website is for</h2>
        <p>It tells you about Rovela and lets you send us a message. Sending a message doesn&apos;t commit you to buy, rent, sell or invest in anything.</p>
        <h2>Photos</h2>
        <p>The photos show a style of place. They aren&apos;t current listings, and they aren&apos;t an offer to sell or rent the buildings in them.</p>
        <h2>The automatic reply</h2>
        <p>The first reply is automatic and can misunderstand you. It isn&apos;t an offer, a valuation or advice. Rely on what an agent confirms with you in writing.</p>
        <h2>Your message</h2>
        <p>Give us details that are true and that you&apos;re allowed to share. Please don&apos;t use the form to send advertising.</p>
        <h2>Guidance on this website</h2>
        <p>Pages such as <Link href="/before-you-pay">Before you pay</Link> are general guidance. Speak to a lawyer before you sign or pay for a property.</p>
        <h2>Your details</h2>
        <p>The <Link href="/privacy">privacy page</Link> explains how we use what you send.</p>
      </div>
    </>
  );
}
