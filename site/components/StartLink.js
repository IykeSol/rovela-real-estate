'use client';
import Link from 'next/link';

// Starts the visitor's message: in the form on this page if there is one, otherwise on the contact page.
export default function StartLink({ about, className, children }) {
  return (
    <Link className={className} href={`/contact?about=${about}#write`} onClick={(e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || !document.getElementById('message')) return;
      e.preventDefault();
      dispatchEvent(new CustomEvent('rovela:start', { detail: about }));
    }}>{children}</Link>
  );
}
