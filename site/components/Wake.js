'use client';
import { useEffect } from 'react';

// The automation sleeps when nobody visits. Wake it once a real person starts using the site.
export default function Wake() {
  useEffect(() => {
    const events = ['pointerdown', 'keydown', 'scroll', 'pointermove'];
    const stop = () => events.forEach((e) => removeEventListener(e, wake));
    function wake() { stop(); fetch('/api/wake').catch(() => {}); }
    events.forEach((e) => addEventListener(e, wake, { passive: true }));
    return stop;
  }, []);
  return null;
}
