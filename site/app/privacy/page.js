import { PageHead } from '@/components/Parts';
import Mail from '@/components/Mail';
import { phone, contactEmail, telegram } from '@/lib/content';

export const metadata = { title: 'Privacy', description: 'How Rovela uses the details you send.', alternates: { canonical: '/privacy' } };

export default function Privacy() {
  return (
    <>
      <PageHead title="How we use your details" />
      <div className="legal">
        <p>When you send us a message, we save it with your name, email and phone number, and send a copy to our own mailbox and our own Telegram, so an agent can contact you. We also email you one confirmation for each new enquiry.</p>
        <h2>Automatic replies</h2>
        <p>Replies in the chat on this website are written by software, using Google Gemini. We take out the name, email and phone number you enter before your messages go to Google. Google may keep and review the rest, so please leave out bank details and other private information.</p>
        <h2>WhatsApp{telegram && ' and Telegram'}</h2>
        <p>If you chat with us on WhatsApp{telegram && ' or Telegram'}, {telegram ? 'those companies handle' : 'WhatsApp handles'} your messages too, under {telegram ? 'their' : 'its'} own privacy rules.{telegram && ' On Telegram the first replies are automatic, in the same way as on this website, and we save your Telegram name with your messages.'}</p>
        <h2>Removing your details</h2>
        <p>Call <a href={phone.link}>{phone.shown}</a>{contactEmail && <> or email <Mail /></>} and ask us to delete them.</p>
      </div>
    </>
  );
}
