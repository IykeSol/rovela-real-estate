import { contactEmail } from '@/lib/content';

export default function Mail({ className }) {
  return contactEmail ? <a className={className} href={`mailto:${contactEmail}`}>{contactEmail}</a> : null;
}
