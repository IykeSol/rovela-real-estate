'use client';
import { useEffect, useRef, useState } from 'react';
import { phone, whatsapp } from '@/lib/content';

const lines = (t) => t.split(/\n+/).filter(Boolean).map((line, i) => <p key={i}>{line}</p>);

// The conversation after the first reply. The parent keeps it, so it survives moving between pages.
export default function Chat({ chat, setChat, arrive }) {
  const [draft, setDraft] = useState('');
  const [waiting, setWaiting] = useState('');
  const [problem, setProblem] = useState('');
  const card = useRef(null);
  const last = useRef(null);
  const box = useRef(null);

  // Just after the first reply, take the visitor to it.
  useEffect(() => {
    if (!arrive) return;
    card.current.focus({ preventScroll: true });
    const { top } = card.current.getBoundingClientRect();
    if (top > innerHeight * 0.5 || top < 0) card.current.scrollIntoView();
  }, [arrive]);

  const shown = useRef(chat.thread.length);
  useEffect(() => {
    if (chat.thread.length > shown.current || waiting) last.current?.scrollIntoView({ block: 'nearest' });
    shown.current = chat.thread.length;
  }, [chat.thread.length, waiting]);

  async function send(e) {
    e.preventDefault();
    const message = draft.trim();
    if (waiting) return;
    if (!message) { setProblem('Type your answer first.'); box.current.focus(); return; }
    setProblem('');
    setDraft('');
    setWaiting(message);
    try {
      const res = await fetch('/api/followup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat: chat.pass, message }) });
      const body = await res.json();
      if (body.closed) { setDraft(message); setChat((c) => ({ ...c, closed: true })); return; }
      if (!res.ok) throw Object.assign(new Error(), { shown: body.message });
      setChat((c) => ({
        ...c,
        thread: [...c.thread, { from: 'you', text: message }, { from: 'rovela', text: body.reply }],
        understood: Object.values(body.understood).some(Boolean) ? body.understood : c.understood,
      }));
      if (matchMedia('(pointer: fine)').matches) box.current?.focus({ preventScroll: true });
    } catch (error) {
      setDraft(message);
      setProblem(error.shown || `That didn't go through, but it's still here. Try again, or call ${phone.shown}.`);
    } finally { setWaiting(''); }
  }

  // On a computer, Enter sends and Shift with Enter starts a new line. Phones use the button.
  const key = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia('(pointer: fine)').matches) send(e); };
  const count = chat.thread.length;

  return (
    <div className="reply" ref={card} tabIndex="-1" role="region" aria-labelledby="reply-title">
      <h3 id="reply-title">Your chat with Rovela</h3>
      <div className="thread" role="log" aria-label="Messages">
        {chat.thread.map((m, i) => (
          <div key={i} className={m.from} ref={i === count - 1 && !waiting ? last : undefined}>
            <span className="who">{m.from === 'you' ? 'You wrote' : 'Rovela replied'}</span>{lines(m.text)}
          </div>
        ))}
        {waiting && <div className="you" ref={last}><span className="who">You wrote</span>{lines(waiting)}</div>}
      </div>
      {waiting && <p className="writing" role="status">Sending your answer<span>.</span><span>.</span><span>.</span></p>}
      {chat.closed || !chat.pass ? (
        <p className="ended">We have your messages, and an agent will take it from here. To add something now, call <a href={phone.link}>{phone.shown}</a> or <a href={whatsapp} target="_blank" rel="noopener">chat on WhatsApp</a>.</p>
      ) : (
        <form className="answer" onSubmit={send} noValidate>
          <label htmlFor="answer">Your answer</label>
          <textarea id="answer" ref={box} rows="2" maxLength="1500" value={draft} onChange={(e) => { setDraft(e.target.value); setProblem(''); }} onKeyDown={key} aria-invalid={Boolean(problem)} aria-describedby="answer-problem" />
          <p className="error" id="answer-problem" role="alert">{problem}</p>
          <button className="button leaf" type="submit" disabled={Boolean(waiting)}>Send answer</button>
          <p className="small">Replies here are automatic. An agent will contact you by phone, WhatsApp or email. To write to us yourself, <a href={whatsapp} target="_blank" rel="noopener">chat on WhatsApp</a>.</p>
        </form>
      )}
    </div>
  );
}
