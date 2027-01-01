import Enquiry from '@/components/Enquiry';
import Mail from '@/components/Mail';
import Apps from '@/components/Apps';
import { PageHead } from '@/components/Parts';
import { phone } from '@/lib/content';

export const metadata = { title: 'Contact', description: 'Call or write to Rovela Real Estate.', alternates: { canonical: '/contact' } };

export default function Contact() {
  return (
    <>
      <PageHead title="Call us or write to us." photo="/images/hero-5.webp" alt="Lit stone path leading to a modern front door at dusk">
        <p className="reach"><a className="big" href={phone.link}>{phone.shown}</a><Mail className="mail" /></p>
        <div className="page-buttons"><a className="button gold" href="#write">Write a message</a><Apps button /></div>
      </PageHead>
      <Enquiry />
    </>
  );
}
