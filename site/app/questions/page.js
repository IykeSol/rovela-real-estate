import Link from 'next/link';
import { PageHead, Answers, CallUs } from '@/components/Parts';
import { questions } from '@/lib/content';

export const metadata = { title: 'Questions', description: 'Answers about writing to Rovela, property and your details.', alternates: { canonical: '/questions' } };

export default function Questions() {
  return (
    <>
      <PageHead title="Questions people ask"><p>Can&apos;t find yours? <Link href="/contact">Ask us directly.</Link></p></PageHead>
      {questions.map((g) => <section className="questions" key={g.group}><h2>{g.group}</h2><Answers items={g.items} /></section>)}
      <CallUs />
    </>
  );
}
