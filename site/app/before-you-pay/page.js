import Link from 'next/link';
import { PageHead } from '@/components/Parts';

export const metadata = { title: 'Before you pay', description: 'What to check before you pay for a house, land or a rented home in Nigeria.', alternates: { canonical: '/before-you-pay' } };

const checks = [
  { name: 'For any property', items: [
    ['See it yourself', 'Go in daylight. If you live far away, send someone you trust and ask for a video call from inside.'],
    ['Know who you are paying', 'Ask for proof that the person is the owner or has the right to act for the owner.'],
    ['Match the names', 'The name on the bank account should be the name on the agreement. If it is different, stop and ask why.'],
    ['Get paper for every payment', 'Ask for a receipt with the date, the amount, the address of the property and a signature.'],
  ] },
  { name: 'When you buy land or a house', items: [
    ['Ask for the title documents', "They may include a Certificate of Occupancy, a Governor's Consent, a deed of assignment and a survey plan."],
    ['Have them checked', 'Your own lawyer can search the land registry of that state to confirm the owner and look for loans or disputes.'],
    ['Check the survey', 'A registered surveyor can confirm the boundaries, and whether the government has marked the land for its own use.'],
    ['Sign before the full payment', 'Let your lawyer read the agreement first. Keep signed copies of everything.'],
  ] },
  { name: 'When you rent', items: [
    ['Ask for the total', 'Rent, agency fee, agreement fee, caution deposit and service charge can all come in the first payment. Get the list in writing.'],
    ['Test the place', 'Open the taps, check the electricity meter and any unpaid bills, and ask the neighbours about water and flooding.'],
    ['Read the agreement', 'Look for the length of the tenancy, how the rent can rise, and how you get your caution deposit back.'],
  ] },
];

export default function BeforeYouPay() {
  return (
    <>
      <PageHead title="Check these before you pay." photo="/images/hero-2.webp" alt="Sunlit three-storey house with glass balconies">
        <p>Property is a lot of money to hand to someone you&apos;ve just met. These checks apply whoever you buy or rent from, including us.</p>
      </PageHead>
      {checks.map((c) => (
        <section className="checks" key={c.name}>
          <h2>{c.name}</h2>
          <ul>{c.items.map(([h, p]) => <li key={h}><h3>{h}</h3><p>{p}</p></li>)}</ul>
        </section>
      ))}
      <section className="note">
        <p>This is general guidance, not legal advice. Rules differ from state to state, so ask a lawyer about your own case.</p>
        <Link className="button gold" href="/contact">Ask us about a property</Link>
      </section>
    </>
  );
}
