import { useEffect, useRef, useState } from 'react';
import { toggleTheme } from '../utils/theme';

export default function Navbar({ active, setActive }) {
  const menu = ['Home', 'About', 'Skills', 'Experience', 'Services', 'Projects', 'Contact', 'Resume'];
  const [open, setOpen] = useState(false);
  const navRef = useRef(null);
  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event) => { if (event.key === 'Escape') setOpen(false); };
    const closeOnOutside = (event) => { if (navRef.current && !navRef.current.contains(event.target)) setOpen(false); };
    document.addEventListener('keydown', closeOnEscape);
    document.addEventListener('pointerdown', closeOnOutside);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('pointerdown', closeOnOutside);
    };
  }, [open]);
  const [dark, setDark] = useState(() => !document.documentElement.classList.contains('light-mode'));

  const handleThemeToggle = () => {
    setDark(toggleTheme());
  };

  const navigate = (section) => {
    setActive(section);
    setOpen(false);
  };

  return (
    <nav ref={navRef} aria-label="Main navigation" className="sticky top-0 z-50 flex min-h-16 items-center border-b border-green-500/20 bg-black/90 px-3 py-3 text-white shadow-lg shadow-black/10 backdrop-blur-xl sm:px-4 md:px-6">
      <div className="relative mr-3 lg:hidden">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={open}
          aria-controls="mobile-navigation"
          className="grid h-10 w-10 place-items-center rounded-xl border border-gray-700 bg-gray-900 text-xl transition hover:border-green-400 hover:text-green-300"
        >
          {open ? '×' : '☰'}
        </button>
        {open && (
          <div id="mobile-navigation" onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false); }} className="absolute left-0 top-12 z-50 flex max-h-[min(70svh,32rem)] w-[min(17rem,calc(100vw-1.5rem))] flex-col gap-1 overflow-y-auto overscroll-contain rounded-2xl border border-gray-700 bg-gray-950 p-3 shadow-2xl shadow-black/40">
            {menu.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => navigate(item)}
                aria-current={active === item ? 'page' : undefined}
                className={'rounded-lg px-3 py-2.5 text-left text-sm transition hover:bg-white/5 ' + (active === item ? 'bg-green-400/10 font-bold text-green-400' : 'text-gray-300')}
              >
                {item}
              </button>
            ))}
          </div>
        )}
      </div>

      <a href="#section-home" onClick={(event) => { event.preventDefault(); navigate('Home'); }} className="min-w-0 flex-1 whitespace-nowrap text-[15px] font-extrabold tracking-tight sm:text-xl md:flex-none">
        MATIUR <span className="text-green-400">RAHAMAN</span>
      </a>

      <div className="ml-auto hidden items-center gap-3 lg:flex xl:gap-5">
        {menu.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => navigate(item)}
            aria-current={active === item ? 'page' : undefined}
            className={active === item ? 'border-b-2 border-green-400 pb-1 font-bold text-green-400' : 'pb-1 text-gray-300 transition hover:text-green-300'}
          >
            {item}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={handleThemeToggle}
        aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
        aria-pressed={!dark}
        title={dark ? 'Switch to light theme' : 'Switch to dark theme'}
        className="ml-2 grid h-10 w-10 shrink-0 sm:ml-3 place-items-center rounded-full border border-gray-700 bg-gray-900 text-lg transition hover:border-green-400"
      >
        <span aria-hidden="true">{dark ? '🌙' : '☀️'}</span>
      </button>
    </nav>
  );
}
