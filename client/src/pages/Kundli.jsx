import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { SectionHead } from '../components/Bits';
import NorthChart from '../components/NorthChart';
import { PLACES, RASHIS, computeKundli, fmtDeg, searchPlaces, tzOffsetMinutes } from '../lib/kundli';

const Kundli3D = lazy(() => import('../components/Kundli3D'));

const DELHI = { label: 'Delhi', detail: 'India', lat: 28.6139, lon: 77.209, fixedTz: 330 };

const nowParts = () => {
  const d = new Date(Date.now() + 330 * 60000);
  return { date: d.toISOString().slice(0, 10), time: d.toISOString().slice(11, 16) };
};

/** preview: show the sky right now (over Delhi) in 3D beside the form until the visitor makes their own chart. */
export default function Kundli({ preview = false }) {
  const [f, setF] = useState({ name: '', date: '', time: '', placeText: 'Delhi' });
  const [place, setPlace] = useState(DELHI);
  const [sugs, setSugs] = useState([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [k, setK] = useState(null);
  const sky = useMemo(() => {
    if (!preview) return null;
    try { const n = nowParts(); return computeKundli({ ...n, tzMinutes: 330, lat: DELHI.lat, lon: DELHI.lon }); } catch { return null; }
  }, [preview]);
  const ctrl = useRef(null);

  // Suggestions as the visitor types the city
  useEffect(() => {
    const q = f.placeText;
    if (place && q === place.label) { setSugs([]); return undefined; }
    if (q.trim().length < 2) { setSugs([]); return undefined; }
    const t = setTimeout(async () => {
      ctrl.current?.abort(); ctrl.current = new AbortController();
      const list = await searchPlaces(q, ctrl.current.signal);
      setSugs(list); setActive(list.length ? 0 : -1); setOpen(true);
    }, 220);
    return () => clearTimeout(t);
  }, [f.placeText, place]);

  const choose = (p) => { setPlace(p); setF((cur) => ({ ...cur, placeText: p.label })); setSugs([]); setOpen(false); setErr(''); };
  const onPlaceKey = (e) => {
    if (!open || !sugs.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => (i + 1) % sugs.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => (i - 1 + sugs.length) % sugs.length); }
    else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); choose(sugs[active]); }
    else if (e.key === 'Escape') setOpen(false);
  };

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (!f.date || !f.time) { setErr('Please enter your birth date and time.'); return; }
    const [y] = f.date.split('-').map(Number);
    if (y < 1800 || y > 2100) { setErr('Please enter a year between 1800 and 2100.'); return; }
    let p = place && f.placeText === place.label ? place : null;
    if (!p) { // typed but not picked: take the best match
      setBusy(true);
      const list = await searchPlaces(f.placeText).catch(() => []);
      setBusy(false);
      if (!list.length) { setErr('We couldn’t find that place. Try the nearest town or city.'); return; }
      p = list[0]; choose(p);
    }
    if (Math.abs(p.lat) > 66) { setErr('Kundli houses can’t be calculated this close to the poles.'); return; }
    try {
      const tz = p.timezone ? tzOffsetMinutes(p.timezone, f.date, f.time) : p.fixedTz;
      setK(computeKundli({ date: f.date, time: f.time, tzMinutes: tz, lat: p.lat, lon: p.lon }));
      setTimeout(() => {
        const el = document.getElementById('kundli-result');
        if (!el) return;
        if (window.__lenis) window.__lenis.scrollTo(el, { offset: -80 }); else el.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    } catch { setErr('Could not calculate this chart. Please check the details.'); }
  };

  const summary = useMemo(() => {
    if (!k) return null;
    const moon = k.grahas.find((g) => g.key === 'moon');
    return { lagna: RASHIS[k.lagna.sign], rashi: RASHIS[moon.sign], nak: moon.nakshatra, pada: moon.pada };
  }, [k]);

  return (
    <section className="sec kundli">
      <div className="wrap">
        <SectionHead eyebrow="Free · Instant · Private" title="Your 3D Kundli"
          sub="See where the planets were at the moment you were born: in the solar system, against the zodiac, and in your Kundli chart." />

        <div className={sky && !k ? 'kpreview' : undefined}>
        <form className="card pad kform" onSubmit={submit}>
          <label>Name <span className="muted">(optional)</span>
            <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Your name" />
          </label>
          <label>Date of birth
            <input type="date" required value={f.date} min="1800-01-01" max="2100-12-31" onChange={(e) => setF({ ...f, date: e.target.value })} />
          </label>
          <label>Time of birth
            <input type="time" required value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} />
          </label>
          <div className="kplace">
            <label htmlFor="kplace-input">Place of birth</label>
            <input id="kplace-input" value={f.placeText} autoComplete="off" placeholder="Type your birth town or city"
              role="combobox" aria-expanded={open && sugs.length > 0} aria-controls="kplace-list" aria-autocomplete="list"
              aria-activedescendant={active >= 0 ? `kplace-${active}` : undefined}
              onChange={(e) => { setF({ ...f, placeText: e.target.value }); setPlace(null); }}
              onKeyDown={onPlaceKey} onFocus={() => sugs.length && setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} />
            {open && sugs.length > 0 && (
              <ul className="kplace__list" id="kplace-list" role="listbox" data-lenis-prevent>
                {sugs.map((s, i) => (
                  <li key={`${s.label}-${s.lat}`} id={`kplace-${i}`} role="option" aria-selected={i === active}
                    className={i === active ? 'is-on' : ''} onMouseDown={(e) => { e.preventDefault(); choose(s); }}>
                    <b>{s.label}</b>{s.detail && <span>{s.detail}</span>}
                  </li>
                ))}
              </ul>
            )}
            {place && f.placeText === place.label && (
              <small className="kplace__picked">✓ {place.label}{place.detail ? `, ${place.detail}` : ''}</small>
            )}
          </div>
          <button className="btn kform__go" disabled={busy}>{busy ? 'Finding your place…' : 'Create my 3D Kundli'}</button>
          <p className="err" role="status" aria-live="polite">{err}</p>
          <p className="muted small">Your chart is calculated in your browser. Your birth date and time are never sent or stored; only the town name is looked up.</p>
        </form>
        {sky && !k && (
          <div className="kpreview__sky">
            <Suspense fallback={<div className="k3d"><div className="k3d__canvas" /></div>}>
              <Kundli3D k={sky} />
            </Suspense>
            <p className="muted small center">The sky right now over Delhi. Enter your birth details to see the sky when you were born.</p>
          </div>
        )}
        </div>

        {k && (
          <div id="kundli-result" className="kres">
            <div className="kres__summary">
              <div><span>Lagna (Ascendant)</span><b>{summary.lagna[0]} · {summary.lagna[1]}</b><em>{fmtDeg(k.lagna.deg)}</em></div>
              <div><span>Rashi (Moon sign)</span><b>{summary.rashi[0]} · {summary.rashi[1]}</b></div>
              <div><span>Nakshatra</span><b>{summary.nak}</b><em>Pada {summary.pada}</em></div>
            </div>

            <Suspense fallback={<div className="k3d"><div className="k3d__canvas" /></div>}>
              <Kundli3D k={k} />
            </Suspense>
            <p className="muted small center">Planets sit at their real positions on {k.utc.toUTCString().replace(' GMT', ' UTC')}. Distances are compressed so Saturn fits on screen. Lines from Earth show which rashi each graha was in.</p>

            <div className="kres__grid">
              <div className="card pad">
                <h3>{f.name ? `${f.name}’s Kundli` : 'Kundli chart'} <span className="muted small">(North Indian)</span></h3>
                <NorthChart k={k} />
                <p className="muted small">Numbers are rashis (1 = Mesh). ® = retrograde.</p>
              </div>
              <div className="card pad ktable-wrap">
                <h3>Planet positions <span className="muted small">(sidereal, Lahiri)</span></h3>
                <table className="ktable">
                  <thead><tr><th>Graha</th><th>Rashi</th><th>Degree</th><th>Nakshatra</th><th>House</th></tr></thead>
                  <tbody>
                    <tr className="ktable__lagna"><td>Lagna</td><td>{RASHIS[k.lagna.sign][0]}</td><td>{fmtDeg(k.lagna.deg)}</td><td>{k.lagna.nakshatra} {k.lagna.pada}</td><td>1</td></tr>
                    {k.grahas.map((g) => (
                      <tr key={g.key}>
                        <td><i style={{ background: g.color }} />{g.name}{g.retro && !['rahu', 'ketu'].includes(g.key) ? ' ®' : ''}</td>
                        <td>{RASHIS[g.sign][0]}</td><td>{fmtDeg(g.deg)}</td><td>{g.nakshatra} {g.pada}</td><td>{g.house}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="muted small">Ayanamsa {fmtDeg(k.ayanamsa)} · whole-sign houses · mean nodes.</p>
              </div>
            </div>

            <div className="cta mt">
              <h2>Want to know what your Kundli says?</h2>
              <p>An astrologer can read your chart for marriage, career, health and timing.</p>
              <Link to="/astrologers?topic=kundli" className="btn">Get it read by an astrologer</Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

