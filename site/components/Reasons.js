'use client';
import { useRef, useState } from 'react';
import { services } from '@/lib/content';
import StartLink from './StartLink';

export default function Reasons() {
  const [on, setOn] = useState(0);
  const tabs = useRef([]);
  const key = (e) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    const to = step ? (on + step + services.length) % services.length : e.key === 'Home' ? 0 : e.key === 'End' ? services.length - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    setOn(to);
    tabs.current[to].focus();
  };
  return (
    <div className="reasons-grid">
      <div className="tabs" role="tablist" aria-label="What brings you to Rovela?" aria-orientation="vertical" onKeyDown={key}>
        {services.map((s, i) => (
          <button key={s.id} ref={(el) => { tabs.current[i] = el; }} type="button" role="tab" id={`t-${s.id}`} aria-controls={`p-${s.id}`} aria-selected={i === on} tabIndex={i === on ? 0 : -1} onClick={() => setOn(i)}>{s.name}</button>
        ))}
      </div>
      <div className="panels">
        {services.map((s, i) => (
          <div key={s.id} role="tabpanel" id={`p-${s.id}`} aria-labelledby={`t-${s.id}`} hidden={i !== on}>
            <div className="gable"><img src={s.photo} width="1000" height="1150" loading="lazy" alt={s.alt} /></div>
            <div className="words"><p>{s.short}</p><StartLink className="button leaf" about={s.id}>{s.button}</StartLink></div>
          </div>
        ))}
      </div>
    </div>
  );
}
