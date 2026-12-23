import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CHIPS, TOPICS } from '../lib/topics';
import { routeQuery } from '../lib/route';
import { useApi } from '../lib/api';
import { DRISHTI_URL } from '../lib/links';
import SolarHero3D, { BODIES } from './SolarHero3D';

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

const HERO_CHIPS = ['marriage', 'study', 'health', 'family', 'land'];
// Shown when a body is selected. Vedic graha names for the seven visible grahas.
const GRAHA_INFO = {
  sun: { name: 'Sun', graha: 'Surya', text: 'The soul, vitality and authority.' },
  moon: { name: 'Moon', graha: 'Chandra', text: 'The mind and emotions. Your Rashi is the sign the Moon was in at birth.' },
  mercury: { name: 'Mercury', graha: 'Budh', text: 'Intellect, speech and business.' },
  venus: { name: 'Venus', graha: 'Shukra', text: 'Love, marriage, beauty and comfort.' },
  earth: { name: 'Earth', graha: null, text: 'Where every Kundli is seen from: the grahas are placed as they appear from Earth.' },
  mars: { name: 'Mars', graha: 'Mangal', text: 'Energy, courage, land and siblings.' },
  jupiter: { name: 'Jupiter', graha: 'Guru', text: 'Wisdom, growth, children and fortune.' },
  saturn: { name: 'Saturn', graha: 'Shani', text: 'Discipline, karma, delay and endurance.' },
  uranus: { name: 'Uranus', graha: null, text: 'Not one of the nine grahas of Vedic astrology.' },
  neptune: { name: 'Neptune', graha: null, text: 'Not one of the nine grahas of Vedic astrology.' },
};

// Copy can be overridden by the host page (the Shopify theme section passes its editor settings).
const TEXT = (typeof window !== 'undefined' && window.JVH_CONFIG && window.JVH_CONFIG.text) || {};
const ROTATE = TEXT.words && TEXT.words.length ? TEXT.words : ['Career', 'Relationship', 'Health', 'Family Issue'];
const T_LEAD = TEXT.lead || 'Curious about your';
const T_SUB = TEXT.sub || 'Let the stars reveal what lies ahead.';
const T_PLACEHOLDER = TEXT.placeholder || 'What’s on your mind today?';

/** Cycles through words every `ms`, sliding each one in. */
function RotatingWord({ words, ms = 2000 }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => { if (!document.hidden) setI((n) => (n + 1) % words.length); }, ms);
    return () => clearInterval(id);
  }, [words.length, ms]);
  // the box eases to the current word's width, so the "?" always sits right after it
  const box = useRef(null);
  const [w, setW] = useState(null);
  useEffect(() => {
    const measure = () => { const el = box.current?.children[i]; if (el) setW(el.scrollWidth); };
    measure();
    document.fonts?.ready.then(measure);
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [i]);
  return (
    <span className="rot" ref={box} style={w ? { width: w } : undefined}>
      {words.map((w, k) => <em key={w} className={'rot__w' + (k === i ? ' is-on' : '') + (k === (i - 1 + words.length) % words.length ? ' is-out' : '')}>{w}</em>)}
    </span>
  );
}

export default function SearchHero() {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [listening, setListening] = useState(false);
  const [lang, setLang] = useState('en-IN');
  const [photo, setPhoto] = useState(null);
  const recRef = useRef(null);
  const fileRef = useRef(null);
  const [narrow] = useState(() => typeof window !== 'undefined' && window.innerWidth < 480);

  const go = (topic, query) => {
    const p = new URLSearchParams();
    if (topic) p.set('topic', topic);
    if (query) p.set('q', query);
    nav('/astrologers?' + p.toString());
  };

  const [products] = useApi('/products');
  const [astrologers] = useApi('/astrologers');
  const search = (text) => {
    const r = routeQuery(text, { products, astrologers });
    if (!r) return;
    setStatus(r.label);
    if (r.external === 'drishti') { window.open(DRISHTI_URL, '_blank', 'noopener'); return; }
    nav(r.to);
  };

  // ---- voice ----
  useEffect(() => () => recRef.current?.abort(), []);
  const toggleVoice = () => {
    if (listening) { recRef.current?.stop(); return; }
    const rec = new SR();
    rec.lang = lang;
    rec.interimResults = true;
    rec.onresult = (e) => {
      let text = '';
      let final = false;
      for (let i = e.resultIndex; i < e.results.length; i++) { text += e.results[i][0].transcript; if (e.results[i].isFinal) final = true; }
      setQ(text);
      if (final) { rec.stop(); search(text); }
    };
    rec.onerror = (e) => setStatus(e.error === 'not-allowed' ? 'Microphone access is blocked. Please allow it and try again.' : 'Didn’t catch that. Please try again.');
    rec.onend = () => setListening(false);
    recRef.current = rec;
    try { rec.start(); setListening(true); setStatus('Listening… ask your question'); } catch { setStatus('Voice search could not start.'); }
  };

  // ---- photo ----
  const onFile = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!f.type.startsWith('image/')) { setStatus('Please choose an image file.'); return; }
    const url = URL.createObjectURL(f);
    setPhoto(url);
  };
  // Kundli photo: Drishti reads the printed birth details and the chat starts with them. Palm: astrologers for palmistry.
  const pickPhotoKind = async (topic) => {
    const src = photo;
    setPhoto(null);
    if (topic !== 'kundli') { URL.revokeObjectURL(src); if (topic) go(topic, ''); return; }
    setStatus('Reading the birth details on your Kundli…');
    try {
      let blob = await (await fetch(src)).blob();
      try {
        const img = await createImageBitmap(blob), k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        blob = (await new Promise((done) => c.toBlob(done, 'image/jpeg', 0.85))) || blob;
      } catch { /* send the original */ }
      URL.revokeObjectURL(src);
      const res = await fetch('https://drishti-2oe9.onrender.com/api/kundli-photo', { method: 'POST', headers: { 'Content-Type': blob.type || 'image/jpeg' }, body: blob, signal: AbortSignal.timeout(60000) });
      const out = await res.json();
      if (out.ok && out.found && out.message) { window.location.href = '/pages/drishti?q=' + encodeURIComponent(out.message); return; }
      setStatus('I couldn’t read birth details on that photo. Please enter them here.');
    } catch { URL.revokeObjectURL(src); setStatus('I couldn’t read that photo. Please enter your birth details here.'); }
    nav('/kundli');
  };

  // ---- scroll zoom: 0 at the top of the hero, 1 when its runway has been scrolled ----
  const secRef = useRef(null);
  const progress = useRef(0);
  const sys = useRef(null);
  const [paused, setPaused] = useState(false);
  const [focus, setFocus] = useState('system');
  useEffect(() => {
    const sec = secRef.current;
    if (!sec) return undefined;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = sec.getBoundingClientRect();
      const runway = Math.max(1, sec.offsetHeight - sec.firstElementChild.offsetHeight);
      const p = Math.min(1, Math.max(0, -r.top / runway));
      progress.current = p;
      sec.style.setProperty('--p', p.toFixed(4));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('resize', onScroll);
    return () => { cancelAnimationFrame(raf); document.removeEventListener('scroll', onScroll, { capture: true }); window.removeEventListener('resize', onScroll); };
  }, []);
  const pick = (key) => { const k = key || 'system'; setFocus(k); sys.current?.focus(k); };
  const stageRef = useRef(null);
  const fullscreen = () => {
    const st = stageRef.current;
    if (document.fullscreenElement) document.exitFullscreen?.();
    else (st.requestFullscreen || st.webkitRequestFullscreen)?.call(st);
  };
  const info = focus !== 'system' ? GRAHA_INFO[focus] : null;

  return (
    <section className="cosmos" ref={secRef} aria-label="Ask a question">
      <div className="cosmos__stage" ref={stageRef}>
        <div className="cosmos__nebula" aria-hidden="true" />
        <SolarHero3D ref={sys} progress={progress} onSelect={(k) => setFocus(k || 'system')} />

        <div className="cosmos__content">
          <h1 className="cosmos__title" aria-label={`${T_LEAD} ${ROTATE.join(', ')}?`}>
            <span aria-hidden="true">{T_LEAD}<br /><RotatingWord words={ROTATE} />?</span>
          </h1>
          <p className="cosmos__sub">{T_SUB}</p>
          <form className="csearch" role="search" onSubmit={(e) => { e.preventDefault(); search(q); }}>
            <input
              type="search" value={q} onChange={(e) => setQ(e.target.value)} enterKeyHint="search"
              placeholder={T_PLACEHOLDER} aria-label="Your question"
            />
            {SR && (
              <button type="button" className="lang-toggle" onClick={() => setLang(lang === 'en-IN' ? 'hi-IN' : 'en-IN')}
                aria-label={`Voice language: ${lang === 'en-IN' ? 'English' : 'Hindi'}. Tap to switch.`} title="Voice language">
                <span className={lang === 'en-IN' ? 'is-on' : ''}>EN</span><span className={lang === 'hi-IN' ? 'is-on' : ''}>हि</span>
              </button>
            )}
            {SR && (
              <button type="button" className={'cicon' + (listening ? ' is-on' : '')} onClick={toggleVoice}
                aria-label={listening ? 'Stop voice search' : 'Search by voice'} aria-pressed={listening}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
              </button>
            )}
            <button type="button" className="cicon" onClick={() => fileRef.current.click()} aria-label="Search by photo (palm or Kundli)">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
            <button type="submit" className="csearch__go">Search</button>
          </form>
          <p className="cosmos__status" role="status" aria-live="polite">{status}</p>

          <div className="cchips">
            {HERO_CHIPS.map((k) => <button key={k} type="button" className="cchip" onClick={() => go(k, '')}>{TOPICS[k].label}</button>)}
          </div>

        </div>

        {info && (
          <div className="cinfo" role="status">
            <b>{info.name}</b>{info.graha && <span> · {info.graha}</span>}
            <p>{info.text}</p>
            {info.graha && <Link to="/kundli">See where it was when you were born →</Link>}
          </div>
        )}

        <div className="cosmos__ctrl">
          <div className="cbar">
            <label className="cselect">
              <span className="sr-only">Focus on</span>
              <select value={focus} onChange={(e) => pick(e.target.value)}>
                <option value="system">Solar system</option>
                {BODIES.map((b) => <option key={b.key} value={b.key}>{b.name}</option>)}
              </select>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
            </label>
            <div className="cbar__btns">
              <button type="button" onClick={() => sys.current?.zoom(1 / 1.35)} aria-label="Zoom out"><svg viewBox="0 0 24 24"><path d="M5 12h14" /></svg></button>
              <button type="button" onClick={() => sys.current?.zoom(1.35)} aria-label="Zoom in"><svg viewBox="0 0 24 24"><path d="M5 12h14M12 5v14" /></svg></button>
              <button type="button" onClick={() => { setFocus('system'); sys.current?.reset(); }} aria-label="Reset view"><svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5" /></svg></button>
              <button type="button" onClick={() => { setPaused(!paused); sys.current?.setPaused(!paused); }} aria-label={paused ? 'Play' : 'Pause'} aria-pressed={paused}>
                {paused ? <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" className="fill" /></svg> : <svg viewBox="0 0 24 24"><path d="M8 5h3v14H8zM13 5h3v14h-3z" className="fill" /></svg>}
              </button>
              <button type="button" onClick={fullscreen} aria-label="Full screen"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" /></svg></button>
            </div>
          </div>
          <p className="cosmos__hint">Drag to rotate · Select a planet · Scroll or pinch to zoom</p>
        </div>
      </div>

      {photo && (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="photo-title" onClick={(e) => e.target === e.currentTarget && pickPhotoKind(null)}>
          <div className="modal__card">
            <img src={photo} alt="Your upload" />
            <p id="photo-title" className="modal__title">What is this photo?</p>
            <button className="opt" onClick={() => pickPhotoKind('palm')} autoFocus>✋ Palm reading</button>
            <button className="opt" onClick={() => pickPhotoKind('kundli')}>📜 Kundli chart</button>
            <button className="linkish" onClick={() => { URL.revokeObjectURL(photo); setPhoto(null); }}>Cancel</button>
          </div>
        </div>
      )}
    </section>
  );
}

