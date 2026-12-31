'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { starts, phone } from '@/lib/content';

const wants = { buy: 'Buy', rent: 'Rent', sell: 'Sell', invest: 'Invest' };
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const problems = (f, starter) => ({
  message: starter && f.message.trim() === starter.trim() ? 'Finish the sentence with a place, a size or a budget.' : f.message.trim().length < 10 ? 'Tell us a little more, at least a few words.' : '',
  name: f.name.trim().length < 2 ? 'Enter your name so we know who to reply to.' : '',
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim()) ? '' : 'Enter a full email address, with the @ sign and the ending.',
});

export default function Enquiry() {
  const [fields, setFields] = useState({ message: '', name: '', phone: '', email: '', website: '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);
  const [reply, setReply] = useState(null);
  const starter = useRef('');
  const section = useRef(null);
  const box = useRef(null);
  const card = useRef(null);

  // Links around the site can start the message. They never replace something the visitor typed.
  const start = useCallback((about) => {
    const words = Object.hasOwn(starts, about) ? starts[about] : '';
    if (!words) return;
    const last = starter.current;
    setFields((f) => (!f.message.trim() || f.message === last ? { ...f, message: words } : f));
    starter.current = words;
    section.current.scrollIntoView();
    setTimeout(() => { const b = box.current; if (b) { b.focus({ preventScroll: true }); b.setSelectionRange(b.value.length, b.value.length); } }, 80);
  }, []);
  useEffect(() => {
    const heard = (e) => start(e.detail);
    addEventListener('rovela:start', heard);
    start(new URLSearchParams(location.search).get('about'));
    return () => removeEventListener('rovela:start', heard);
  }, [start]);

  useEffect(() => {
    if (!reply) return;
    card.current.focus({ preventScroll: true });
    const { top } = card.current.getBoundingClientRect();
    if (top > innerHeight * 0.6 || top < 0) card.current.scrollIntoView();
  }, [reply]);

  const change = (e) => {
    const { name, value } = e.target;
    const next = { ...fields, [name]: value };
    setFields(next);
    if (errors[name]) setErrors({ ...errors, [name]: problems(next, starter.current)[name] });
  };

  async function submit(e) {
    e.preventDefault();
    if (sending) return;
    const found = problems(fields, starter.current);
    setErrors(found);
    const bad = Object.keys(found).find((k) => found[k]);
    if (bad) { document.getElementById(bad).focus(); return; }
    setSending(true);
    setStatus('Sending your message.');
    const slow = setTimeout(() => setStatus('Still sending. This can take about 20 seconds.'), 4000);
    try {
      const res = await fetch('/api/enquiry', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(fields) });
      const body = await res.json();
      if (!res.ok) throw Object.assign(new Error(), { shown: body.message });
      setStatus('Sent. Our reply is on this page.');
      setReply({ ...body, message: fields.message.trim() });
      setFields((f) => ({ ...f, message: '' }));
    } catch (error) {
      setStatus(error.shown || `Your message didn't go through, but it's still here. Try again, or call ${phone.shown}.`);
    } finally { clearTimeout(slow); setSending(false); }
  }

  const field = (name) => ({ id: name, name, value: fields[name], onChange: change });
  const checked = (name) => ({ ...field(name), required: true, 'aria-invalid': Boolean(errors[name]), 'aria-describedby': `${name}-error` });
  const error = (name) => <p className="error" id={`${name}-error`}>{errors[name]}</p>;
  const u = reply?.understood || {};
  const facts = [['You want to', wants[u.intent]], ['Property', u.property_type], ['Place', u.location], ['Bedrooms', u.bedrooms === '0' ? '' : u.bedrooms], ['Budget', u.budget], ['When', u.timeline]].filter(([, v]) => v);

  return (
    <section className="write" id="write" ref={section}>
      <div className="write-in">
        <div className="write-form">
          <h2>Write it the way you&apos;d say it.</h2>
          <p>English, Pidgin, French or your own mix. Mention the place, the size, the budget or the date if you know them.</p>
          <form onSubmit={submit} noValidate>
            <div className="field wide"><label htmlFor="message">Your message</label><textarea ref={box} rows="5" maxLength="1500" {...checked('message')} />{error('message')}</div>
            <div className="field"><label htmlFor="name">Your name</label><input autoComplete="name" maxLength="100" {...checked('name')} />{error('name')}</div>
            <div className="field"><label htmlFor="phone">Phone number (optional)</label><input type="tel" autoComplete="tel" maxLength="40" {...field('phone')} /></div>
            <div className="field wide"><label htmlFor="email">Email</label><input type="email" autoComplete="email" maxLength="200" {...checked('email')} />{error('email')}</div>
            <div className="trap" aria-hidden="true"><label htmlFor="website">Leave this empty</label><input tabIndex="-1" autoComplete="off" {...field('website')} /></div>
            <button className="button gold" type="submit" disabled={sending}>Send message</button>
            <p className="status" role="status">{status}</p>
            <p className="small">You&apos;ll get an automatic reply here first, then an agent will contact you. See <Link href="/privacy">how we use your details</Link>.</p>
          </form>
        </div>
        {reply ? (
          <div className="reply" ref={card} tabIndex="-1" role="region" aria-labelledby="reply-title">
            <h3 id="reply-title">Thank you. We have your message.</h3>
            <p className="said">&quot;{reply.message}&quot;</p>
            <div className="letter">{reply.reply.split(/\n+/).filter(Boolean).map((line, i) => <p key={i}>{line}</p>)}</div>
            {facts.length > 0 && <><h4>Your request</h4><dl>{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{capital(String(v))}</dd></div>)}</dl></>}
          </div>
        ) : (
          <div className="gable room"><img src="/images/room.webp" width="1000" height="1240" loading="lazy" alt="Bright living room with tall windows and white sofas" /></div>
        )}
      </div>
    </section>
  );
}
