'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { pages, phone } from '@/lib/content';
import Mail from './Mail';
import Apps from './Apps';

export default function Header() {
  const path = usePathname();
  const menu = useRef(null);
  const [open, setOpen] = useState(false);
  const show = () => { menu.current.showModal(); setOpen(true); };
  const hide = () => menu.current.close();

  // The full menu row appears on wide screens, so the pop-up menu closes there.
  useEffect(() => {
    const wide = matchMedia('(min-width: 1101px)');
    const change = () => { if (wide.matches) menu.current?.close(); };
    wide.addEventListener('change', change);
    return () => wide.removeEventListener('change', change);
  }, []);

  const links = (inMenu) => pages.map((p) => (
    <Link key={p.href} href={p.href} aria-current={path === p.href ? 'page' : undefined} onClick={inMenu ? hide : undefined}>{p.name}</Link>
  ));

  return (
    <header className="top">
      <Link className="brand" href="/"><img src="/images/logo-light.webp" width="1110" height="545" alt="Rovela home" /></Link>
      <nav className="row" aria-label="Main">{links(false)}</nav>
      <a className="call" href={phone.link}>{phone.shown}</a>
      <button className="burger" type="button" aria-label="Open menu" aria-haspopup="dialog" aria-expanded={open} onClick={show}>
        <span /><span /><span />
      </button>
      <dialog className="menu" ref={menu} aria-label="Menu" onClose={() => setOpen(false)}>
        <div className="menu-top">
          <Link className="brand" href="/" onClick={hide}><img src="/images/logo-light.webp" width="1110" height="545" alt="Rovela home" /></Link>
          <button className="burger close" type="button" aria-label="Close menu" onClick={hide}><span /><span /></button>
        </div>
        <nav aria-label="Menu">{links(true)}</nav>
        <div className="menu-end"><a href={phone.link}>{phone.shown}</a><Mail /><Apps /></div>
      </dialog>
    </header>
  );
}
