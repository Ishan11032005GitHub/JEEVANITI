import { lazy, Suspense, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { SectionHead } from '../components/Bits';
import NorthChart from '../components/NorthChart';
import { PLACES, RASHIS, computeKundli, fmtDeg } from '../lib/kundli';

const Kundli3D = lazy(() => import('../components/Kundli3D'));

const tzLabel = (m) => `UTC${m >= 0 ? '+' : '−'}${String(Math.floor(Math.abs(m) / 60)).padStart(2, '0')}:${String(Math.abs(m) % 60).padStart(2, '0')}`;
const TZS = [-480, -420, -360, -300, -240, -180, 0, 60, 120, 180, 210, 240, 270, 300, 330, 345, 360, 390, 420, 480, 540, 570, 600];

export default function Kundli() {
  const [f, setF] = useState({ name: '', date: '', time: '', place: 'Delhi', lat: 28.6139, lon: 77.209, tz: 330 });
  const [adv, setAdv] = useState(false);
  const [err, setErr] = useState('');
  const [k, setK] = useState(null);

  const pickPlace = (name) => {
    const p = PLACES.find((x) => x[0].toLowerCase() === name.trim().toLowerCase());
    setF((cur) => (p ? { ...cur, place: p[0], lat: p[1], lon: p[2], tz: p[3] } : { ...cur, place: name }));
    if (!p && name.trim()) setAdv(true);
  };

  const submit = (e) => {
    e.preventDefault();
    setErr('');
    if (!f.date || !f.time) { setErr('Please enter your birth date and time.'); return; }
    const lat = Number(f.lat); const lon = Number(f.lon);
    if (!(lat >= -66 && lat <= 66) || !(lon >= -180 && lon <= 180)) { setErr('Please check the latitude and longitude.'); return; }
    const [y] = f.date.split('-').map(Number);
    if (y < 1800 || y > 2100) { setErr('Please enter a year between 1800 and 2100.'); return; }
    try {
      setK(computeKundli({ date: f.date, time: f.time, tzMinutes: Number(f.tz), lat, lon }));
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
          <label>Place of birth
            <input list="kplaces" value={f.place} onChange={(e) => pickPlace(e.target.value)} placeholder="Start typing a city" />
            <datalist id="kplaces">{PLACES.map((p) => <option key={p[0]} value={p[0]} />)}</datalist>
          </label>
          <button type="button" className="linkish kform__adv" onClick={() => setAdv(!adv)} aria-expanded={adv}>
            {adv ? 'Hide' : 'City not listed? Enter'} latitude, longitude & time zone
          </button>
          {adv && (
            <div className="kform__row">
              <label>Latitude<input inputMode="decimal" value={f.lat} onChange={(e) => setF({ ...f, lat: e.target.value })} /></label>
              <label>Longitude<input inputMode="decimal" value={f.lon} onChange={(e) => setF({ ...f, lon: e.target.value })} /></label>
              <label>Time zone
                <select value={f.tz} onChange={(e) => setF({ ...f, tz: Number(e.target.value) })}>
                  {TZS.map((m) => <option key={m} value={m}>{tzLabel(m)}{m === 330 ? ' (India)' : ''}</option>)}
                </select>
              </label>
            </div>
          )}
          <button className="btn kform__go">Create my 3D Kundli</button>
          <p className="err" role="status" aria-live="polite">{err}</p>
          <p className="muted small">Calculated in your browser. Your birth details are not sent or stored.</p>
        </form>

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

