import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { fmtHour, initials, rupees } from '../lib/api';
import { useCart } from '../lib/cart';
import { DRISHTI_URL } from '../lib/links';

export function Avatar({ name, photo, size = 84 }) {
  return photo
    ? <img className="avatar" src={photo} alt={name} width={size} height={size} style={{ width: size, height: size }} />
    : <div className="avatar avatar--ph" style={{ width: size, height: size, fontSize: size / 2.8 }} aria-hidden="true">{initials(name)}</div>;
}

export function SectionHead({ eyebrow, title, sub }) {
  return (
    <div className="shead">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2>{title}</h2>
      {sub && <p className="muted">{sub}</p>}
    </div>
  );
}

export function AstrologerCard({ a, config, highlight, badge = 'Best match' }) {
  const blocks = config?.blockStarts || [];
  const hours = config?.blockHours || 4;
  return (
    <article className={'card astro' + (highlight ? ' is-match' : '')} id={a.slug}>
      {highlight && <span className="match-badge">{badge}</span>}
      <div className="astro__top">
        <Avatar name={a.name} photo={a.photo} />
        <div>
          <h3>{a.name}</h3>
          {a.verified ? (
            <span className="verified">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 9.6 4.2 6.4 3.8 5.6 7 2.8 8.6 4 11.6 2.8 14.6 5.6 16.2 6.4 19.4 9.6 19l2.4 2.2 2.4-2.2 3.2.4.8-3.2 2.8-1.6-1.2-3 1.2-3-2.8-1.6-.8-3.2-3.2.4zm-1.2 13.4-3.5-3.5 1.4-1.4 2.1 2.1 4.6-4.6 1.4 1.4z" /></svg>
              {config?.verifiedLabel || 'Verified'}
            </span>
          ) : null}
        </div>
      </div>
      {(a.rating != null || a.reviews) && (
        <div className="astro__meta">
          {a.rating != null && <span><span className="star" aria-hidden="true">★★★★★</span> <b>{a.rating}</b></span>}
          {a.reviews ? <span>{Number(a.reviews).toLocaleString('en-IN')}+ consultations</span> : null}
        </div>
      )}
      {a.bio && <p className="astro__bio">{a.bio}</p>}
      <div className="tags">
        {a.tags.slice(0, 3).map((t) => <span key={t} className="tag">{t}</span>)}
        {a.tags.length > 3 && <span className="tags__more">+{a.tags.length - 3} more</span>}
      </div>
      {(a.experience != null || a.languages) && (
        <p className="astro__exp">{[a.experience != null && `${a.experience} years of experience`, a.languages && `Speaks ${a.languages}`].filter(Boolean).join(' · ')}</p>
      )}
      <div className="astro__foot">
        <div className="slots-mini" aria-label="Time blocks">
          {blocks.slice(0, 4).map((h, i) => (
            <Link key={h} to={`/book/${a.slug}?block=${i}`}>{fmtHour(h)} – {fmtHour(h + hours)}</Link>
          ))}
        </div>
        <Link className="btn" to={`/book/${a.slug}`}>Book Your Slot</Link>
      </div>
    </article>
  );
}

export function ProductCard({ p }) {
  const { add } = useCart();
  return (
    <article className="card product">
      <Link to={`/product/${p.slug}`} className="product__img" aria-label={p.title}>
        {p.image ? <img src={p.image} alt="" loading="lazy" /> : <ProductArt title={p.title} />}
        {p.compare_at > p.price && <span className="sale">{Math.round((1 - p.price / p.compare_at) * 100)}% off</span>}
      </Link>
      <div className="product__body">
        <Link to={`/product/${p.slug}`} className="product__title">{p.title}</Link>
        <p className="price">{rupees(p.price)} {p.compare_at > p.price && <s>{rupees(p.compare_at)}</s>}</p>
        <button className="btn btn--dark btn--block" onClick={() => add(p)}>Add to cart</button>
      </div>
    </article>
  );
}

// Placeholder art until real product photos are added (set products.image).
export function ProductArt({ title }) {
  let h = 0;
  for (const c of title) h = (h * 31 + c.charCodeAt(0)) % 360;
  return (
    <div className="product__art" style={{ '--h1': h, '--h2': (h + 40) % 360 }} aria-hidden="true">
      <span>{title.split(' ').slice(0, 2).join(' ')}</span>
    </div>
  );
}

export function PhotoSlider({ team }) {
  // Endless horizontal drift. The list is rendered twice and scrollLeft wraps at the halfway point,
  // so it never jumps; people can still swipe or drag it. Pauses on hover, focus, touch and when hidden.
  const track = useRef(null);
  const [playing, setPlaying] = useState(() => typeof window === 'undefined' || !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const hold = useRef(false);
  useEffect(() => {
    const el = track.current;
    if (!el || !playing) return undefined;
    let raf = 0, last = 0, pos = el.scrollLeft;
    const SPEED = 28; // px per second (reference: 5 cards per 44s)
    const tick = (t) => {
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min(64, t - last) : 0; last = t;
      const half = el.scrollWidth / 2;
      if (hold.current || document.hidden || half <= el.clientWidth) { pos = el.scrollLeft; return; }
      if (Math.abs(el.scrollLeft - pos) > 2) pos = el.scrollLeft; // user moved it
      pos += (SPEED * dt) / 1000;
      if (pos >= half) pos -= half;
      el.scrollLeft = pos;
    };
    raf = requestAnimationFrame(tick);
    const on = () => { hold.current = true; }, off = () => { hold.current = false; };
    const evs = [['pointerenter', on], ['pointerleave', off], ['focusin', on], ['focusout', off], ['touchstart', on], ['touchend', off]];
    evs.forEach(([e, f]) => el.addEventListener(e, f, { passive: true }));
    const wrap = () => { const half = el.scrollWidth / 2; if (el.scrollLeft >= half) el.scrollLeft -= half; else if (el.scrollLeft <= 0) el.scrollLeft += half; };
    el.addEventListener('scroll', wrap, { passive: true });
    return () => { cancelAnimationFrame(raf); evs.forEach(([e, f]) => el.removeEventListener(e, f)); el.removeEventListener('scroll', wrap); };
  }, [playing, team]);
  // mouse drag (touch already swipes natively)
  useEffect(() => {
    const el = track.current;
    if (!el) return undefined;
    let x0 = 0, s0 = 0, down = false;
    const dn = (e) => { if (e.pointerType !== 'mouse') return; down = true; x0 = e.clientX; s0 = el.scrollLeft; el.style.cursor = 'grabbing'; };
    const mv = (e) => { if (down) { el.scrollLeft = s0 - (e.clientX - x0); } };
    const up = () => { down = false; el.style.cursor = ''; };
    el.addEventListener('pointerdown', dn); window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    return () => { el.removeEventListener('pointerdown', dn); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
  }, [team]);

  // fade up when it scrolls into view
  const secRef = useRef(null);
  useEffect(() => {
    const el = secRef.current;
    if (!el) return undefined;
    if (!('IntersectionObserver' in window)) { el.classList.add('visible'); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('visible'); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, [team]);

  if (!team?.length) return null;
  const card = (t, i, dup) => (
    <figure key={(dup ? 'd' : '') + (t.id ?? i)} className="people__card" aria-hidden={dup || undefined}>
      {t.photo ? <img src={t.photo} alt={dup ? '' : (/concept/.test(t.photo) ? `Illustrative ${t.role} portrait` : t.name)} loading="lazy" draggable="false" /> : <div className="people__ph" aria-hidden="true">{initials(t.name || t.role)}</div>}
      <figcaption>{t.name && <b>{t.name}</b>}<span className="people__pill">{t.role}</span></figcaption>
    </figure>
  );
  return (
    <section className="sec people reveal" ref={secRef} aria-labelledby="people-h">
      <div className="wrap people__head">
        <div>
          <p className="people__eyebrow">Real connection starts here</p>
          <h2 id="people-h">The people behind<br />your <em>perspective.</em></h2>
        </div>
        <p className="people__side">Astrologers, our founder and the team.<br />One shared vision: a more thoughtful way forward.</p>
      </div>
      <div className="wrap">
        <div className="people__track" ref={track} tabIndex={0} aria-label="Our team">
          {team.map((t, i) => card(t, i, false))}
          {team.map((t, i) => card(t, i, true))}
        </div>
        <div className="people__foot">
          <span>Meet the Jeevaniti collective</span>
          {team.some((t) => /concept/.test(t.photo || '')) && <span className="people__note">Concept portraits · official team photos coming soon</span>}
          <button type="button" className="people__toggle" onClick={() => setPlaying((v) => !v)} aria-pressed={!playing}>
            {playing ? 'Pause motion' : 'Play motion'}
          </button>
        </div>
      </div>
    </section>
  );
}

// Trust points shown on the current Jeevan Niti site (keep them true).
const TRUST = [
  { n: 4500, suffix: '+', label: 'Happy customers' },
  { n: 50, suffix: '+', label: 'Verified astrologers' },
  { n: 24, suffix: '×7', label: 'WhatsApp support' },
  { text: 'Certified', label: 'Natural products' },
];

function CountUp({ to, suffix }) {
  const ref = useRef(null);
  const [v, setV] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) { setV(to); return undefined; }
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const step = (t) => {
        const p = Math.min(1, (t - t0) / 1400);
        setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [to]);
  return <b ref={ref}>{v.toLocaleString('en-IN')}{suffix}</b>;
}

const Stars = ({ n }) => (
  <div className="stars" aria-label={`${n} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((i) => <span key={i} className={i <= n ? 'on' : ''}>★</span>)}
  </div>
);

function ReviewCard({ t }) {
  return (
    <figure className="rcard">
      <div className="rcard__top">
        <Avatar name={t.name} size={46} />
        <figcaption>
          <b>{t.name}</b>
          <span>{t.place}{t.date_label ? ` · ${t.date_label}` : ''}</span>
        </figcaption>
        <Stars n={t.rating || 5} />
      </div>
      <blockquote>{t.text}</blockquote>
      {t.topic && <span className="rcard__tag">{t.topic}</span>}
    </figure>
  );
}

export function Testimonials({ data }) {
  if (!data) return null;
  const quotes = data.quotes || [];
  return (
    <section className="sec testi" id="reviews">
      <div className="wrap">
        <SectionHead eyebrow="Trusted across India" title="What People Say About Jeevan Niti" sub="Real words from people we have guided and served." />

        <div className="trust">
          {TRUST.map((x) => (
            <div key={x.label} className="trust__item">{x.text ? <b>{x.text}</b> : <CountUp to={x.n} suffix={x.suffix} />}<span>{x.label}</span></div>
          ))}
        </div>

        {data.videos.length > 0 && (
          <div className="grid grid--4 testi-videos">
            {data.videos.map((v) => (
              <figure key={v.id}>
                <video src={v.video_url} controls playsInline preload="metadata" />
                <figcaption><b>{v.name}</b>{v.place && ` · ${v.place}`}</figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>

      {/* One row of reviews drifting sideways (swipeable on phones) */}
      {quotes.length > 0 && (
        <div className="marquee" aria-label="Customer reviews">
          <div className="marquee__row">
            <div className="marquee__track">
              {[...quotes, ...quotes].map((t, i) => (
                <div key={`${t.id}-${i}`} className="marquee__item" aria-hidden={i >= quotes.length ? 'true' : undefined}>
                  <ReviewCard t={t} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="wrap testi__cta">
        <Link to="/astrologers" className="btn">Talk to a verified astrologer</Link>
        <Link to="/kundli" className="btn btn--ghost">Get your free 3D Kundli</Link>
      </div>
    </section>
  );
}

export function DristiCTA() {
  return (
    <section className="sec">
      <div className="wrap">
        <div className="cta">
          <h2>Still Not Sure Where to Begin?</h2>
          <p>Tell Drishti what’s on your mind. It will help you understand your situation and point you to the right astrologer.</p>
          <a href={DRISHTI_URL} target="_blank" rel="noopener" className="btn">Talk to Drishti</a>
        </div>
      </div>
    </section>
  );
}

/** Horizontal, swipeable rail with arrows; cards snap into place. */
export function Rail({ children, label }) {
  const ref = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const update = () => {
    const el = ref.current; if (!el) return;
    setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  };
  useEffect(() => { update(); const el = ref.current; const ro = new ResizeObserver(update); if (el) ro.observe(el); return () => ro.disconnect(); }, [children]);
  const step = (dir) => () => {
    const el = ref.current; const card = el?.firstElementChild;
    if (!card) return;
    el.scrollBy({ left: dir * (card.getBoundingClientRect().width + 20), behavior: 'smooth' });
  };
  const scrollable = !(edge.start && edge.end);
  return (
    <div className="rail">
      <div className="rail__track" ref={ref} onScroll={update} role="region" aria-label={label} tabIndex={0} data-lenis-prevent-horizontal>
        {children}
      </div>
      {scrollable && (
        <div className="rail__nav">
          <button type="button" className="rail__btn" onClick={step(-1)} disabled={edge.start} aria-label="Previous">‹</button>
          <button type="button" className="rail__btn" onClick={step(1)} disabled={edge.end} aria-label="Next">›</button>
        </div>
      )}
    </div>
  );
}
