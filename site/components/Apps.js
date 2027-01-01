import { whatsapp, telegram } from '@/lib/content';

// Links that open a chat in WhatsApp or Telegram.
export default function Apps({ className, button }) {
  const look = button ? 'button line' : undefined;
  return (
    <span className={className ? 'apps ' + className : 'apps'}>
      <a className={look} href={whatsapp} target="_blank" rel="noopener">Chat on WhatsApp</a>
      {telegram && <a className={look} href={telegram} target="_blank" rel="noopener">Chat on Telegram</a>}
    </span>
  );
}
