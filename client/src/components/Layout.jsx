import { useEffect, useState } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { useMotion } from '../lib/motion';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useCart } from '../lib/cart';
import { DRISHTI_URL } from '../lib/links';

// Brief: no announcement bar; Our Astrologers before products; "Talk to Drishti AI"; no Services in footer.
export default function Layout() {
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  // Smooth (eased) scrolling; skipped when the visitor prefers reduced motion.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const lenis = new Lenis({ duration: 1.1, smoothWheel: true, anchors: { offset: -80 } });
    window.__lenis = lenis;
    let id = requestAnimationFrame(function raf(time) { lenis.raf(time); id = requestAnimationFrame(raf); });
    return () => { cancelAnimationFrame(id); lenis.destroy(); window.__lenis = null; };
  }, []);
  useEffect(() => {
    setOpen(false);
    // Every button/link that opens another page glides back to the top instead of jumping.
    if (window.__lenis) window.__lenis.scrollTo(0, { duration: 0.9 }); else window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname]);
  useMotion(pathname);

  // On the home page, menu links glide to their section (like Contact). Elsewhere they open the page.
  const glide = (id) => (e) => {
    setOpen(false);
    if (pathname !== '/') return; // normal navigation
    const el = id ? document.getElementById(id) : null;
    if (id && !el) return;
    e.preventDefault();
    if (window.__lenis) window.__lenis.scrollTo(el || 0, { offset: -72, duration: 1.2 });
    else window.scrollTo({ top: el ? el.getBoundingClientRect().top + window.scrollY - 72 : 0, behavior: 'smooth' });
  };

  return (
    <>
      <header className="hdr">
        <div className="wrap hdr__in">
          <Link to="/" className="logo" aria-label="Jeevan Niti home" onClick={glide(null)}>|·जीवननीति·|</Link>
          <button className="hdr__burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
            <span /><span /><span />
          </button>
          <nav className={'nav' + (open ? ' is-open' : '')} aria-label="Main">
            <NavLink to="/" end onClick={glide(null)}>Home</NavLink>
            <NavLink to="/astrologers" onClick={glide('astrologers')}>Our Astrologers</NavLink>
            <NavLink to="/kundli" onClick={glide('kundli')}>3D Kundli</NavLink>
            <NavLink to="/shop" onClick={glide('shop')}>Shop</NavLink>
            <NavLink to="/our-story" onClick={() => setOpen(false)}>Our Story</NavLink>
            <NavLink to="/library" onClick={() => setOpen(false)}>Library</NavLink>
            <a href={DRISHTI_URL} target="_blank" rel="noopener" className="nav__dristi">Talk to Drishti AI</a>
            <a href="#contact" onClick={(e) => { setOpen(false); const el = document.getElementById('contact'); if (!el) return; e.preventDefault(); if (window.__lenis) window.__lenis.scrollTo(el, { duration: 1.2 }); else el.scrollIntoView({ behavior: 'smooth' }); }}>Contact</a>
          </nav>
          <div className="hdr__actions">
            <a href={DRISHTI_URL} target="_blank" rel="noopener" className="btn btn--ghost btn--sm hdr__dristi"><span className="hide-sm">Talk to&nbsp;</span>Drishti AI</a>
            <Link to="/cart" className="cart-link" aria-label={`Cart, ${count} items`}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 3.5h2.6l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1l1.7-6.8H6.1" /><circle cx="9.5" cy="20" r="1.4" /><circle cx="17" cy="20" r="1.4" /></svg>
              {count > 0 && <b>{count}</b>}
            </Link>
          </div>
        </div>
      </header>

      <main key={pathname} className="page-enter"><Outlet /></main>

      <footer className="ftr" id="contact">
        <div className="wrap ftr__in">
          <div>
            <div className="logo logo--light">|·जीवननीति·|</div>
            <p>Verified Vedic astrologers and natural gemstones. Guidance in plain words.</p>
          </div>
          <div>
            <h4>Explore</h4>
            <Link to="/astrologers" onClick={glide('astrologers')}>Our Astrologers</Link>
            <Link to="/kundli" onClick={glide('kundli')}>Free 3D Kundli</Link>
            <Link to="/shop" onClick={glide('shop')}>Shop</Link>
            <Link to="/our-story" onClick={() => setOpen(false)}>Our Story</Link>
            <Link to="/library" onClick={() => setOpen(false)}>Library</Link>
            <a href={DRISHTI_URL} target="_blank" rel="noopener">Talk to Drishti AI</a>
          </div>
          <div>
            <h4>Contact</h4>
            <a href="https://wa.me/910000000000">WhatsApp support</a>
            <a href="mailto:support@jeevaniti.com">support@jeevaniti.com</a>
          </div>
        </div>
        <div className="wrap ftr__base">© {new Date().getFullYear()} Jeevan Niti</div>
      </footer>
    </>
  );
}
