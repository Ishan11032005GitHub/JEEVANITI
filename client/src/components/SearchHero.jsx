import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CHIPS, TOPICS } from '../lib/topics';
import { routeQuery } from '../lib/route';
import { useApi } from '../lib/api';
import { DRISHTI_URL } from '../lib/links';
import Hero3D from './Hero3D';

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

export default function SearchHero({ introVideo }) {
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
  const pickPhotoKind = (topic) => { URL.revokeObjectURL(photo); setPhoto(null); if (topic === 'kundli') nav('/kundli'); else go(topic, ''); };

  return (
    <section className={'hero' + (introVideo ? ' hero--split' : '')}>
      <div className="hero__aurora" aria-hidden="true"><i /><i /><i /></div>
      <Mandala />
      <Hero3D />
      <div className="wrap hero__grid">
      <div className="hero__in">
        <p className="hero__badge"><span className="hero__badge-dot" />Vedic astrology · 50+ verified astrologers</p>
        <h1>What would you like <em>guidance</em> on?</h1>
        <p className="hero__sub">Type, speak or upload a photo. We’ll connect you to the right astrologer.</p>

        <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); search(q); }}>
          <svg className="search__lead" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input
            type="search" value={q} onChange={(e) => setQ(e.target.value)} enterKeyHint="search"
            placeholder={narrow ? 'Ask anything…' : 'e.g. When will I get married?'} aria-label="Your question"
          />
          {SR && (
            <button type="button" className="lang-toggle" onClick={() => setLang(lang === 'en-IN' ? 'hi-IN' : 'en-IN')}
              aria-label={`Voice language: ${lang === 'en-IN' ? 'English' : 'Hindi'}. Tap to switch.`} title="Voice language">
              <span className={lang === 'en-IN' ? 'is-on' : ''}>EN</span><span className={lang === 'hi-IN' ? 'is-on' : ''}>हि</span>
            </button>
          )}
          {SR && (
            <button type="button" className={'icon-btn' + (listening ? ' is-on' : '')} onClick={toggleVoice}
              aria-label={listening ? 'Stop voice search' : 'Search by voice'} aria-pressed={listening}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
            </button>
          )}
          <button type="button" className="icon-btn" onClick={() => fileRef.current.click()} aria-label="Search by photo (palm or Kundli)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
          </button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
          <button type="submit" className="btn search__go">Ask</button>
        </form>

        <div className="hero__meta">
          <p className="status" role="status" aria-live="polite">{status}</p>
        </div>

        <div className="chips">
          {CHIPS.map((k) => <button key={k} type="button" className="chip" onClick={() => go(k, '')}>{TOPICS[k].label}</button>)}
        </div>

        <div className="hero__trust">
          <span className="hero__faces" aria-hidden="true"><i>M</i><i>D</i><i>M</i></span>
          <span><b>4,500+</b> happy customers</span>
          <span className="hero__sep" aria-hidden="true">·</span>
          <span><b>24×7</b> WhatsApp support</span>
        </div>
      </div>

      {introVideo && (
        <div className="hero__stage">
          <div className="hero__video">
            <video src={introVideo} autoPlay muted loop playsInline disablePictureInPicture preload="auto" aria-label="Jeevan Niti introduction video" />
          </div>
          <span className="float-badge float-badge--tl" aria-hidden="true">✓ Verified by Jeevan Niti</span>
          <Link to="/kundli" className="float-badge float-badge--br">✦ Free 3D Kundli →</Link>
        </div>
      )}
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

// Slowly turning line mandala behind the headline (pure SVG).
function Mandala() {
  const petals = Array.from({ length: 24 }, (_, i) => i * 15);
  return (
    <svg className="hero__mandala" viewBox="-200 -200 400 400" aria-hidden="true">
      <g className="hero__mandala-spin">
        {[190, 160, 120, 84, 46].map((r) => <circle key={r} r={r} />)}
        {petals.map((a) => (
          <g key={a} transform={`rotate(${a})`}>
            <path d="M0 -160 C 18 -132, 18 -104, 0 -84 C -18 -104, -18 -132, 0 -160 Z" />
            <line y1="-84" y2="-46" />
          </g>
        ))}
        {petals.filter((_, i) => i % 2).map((a) => (
          <path key={`s${a}`} transform={`rotate(${a})`} d="M0 -120 L 9 -100 L 0 -84 L -9 -100 Z" />
        ))}
      </g>
    </svg>
  );
}
