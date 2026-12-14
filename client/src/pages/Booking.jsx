import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Avatar } from '../components/Bits';
import { api, clientId, fmtDate, fmtHour, fmtTime, rupees, useApi } from '../lib/api';
import { useConfig } from '../App';

const CID = clientId();

function nowIST() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

export default function Booking() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const config = useConfig();
  const [astro, astroErr] = useApi('/astrologers/' + slug);
  const [packages] = useApi('/packages');

  const [pkg, setPkg] = useState(null);
  const [date, setDate] = useState(null);
  const [block, setBlock] = useState(Math.max(0, Math.min(3, parseInt(params.get('block') || '0', 10) || 0)));
  const [slots, setSlots] = useState([]);
  const [live, setLive] = useState({ booked: [], viewing: {} });
  const [mine, setMine] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', email: '', concern: '' });
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const heldRef = useRef(null); // {date}
  const formRef = useRef(null);

  useEffect(() => { if (config && !date) setDate(config.dates[0]); }, [config, date]);

  // Slot list + live status for this astrologer/date
  useEffect(() => {
    if (!date) return undefined;
    let es;
    api(`/slots?astrologer=${slug}&date=${date}`).then((d) => { setSlots(d.slots); setLive({ booked: d.booked, viewing: d.viewing }); }).catch(() => {});
    if ('EventSource' in window) {
      es = new EventSource(`/api/slots/stream?astrologer=${slug}&date=${date}`);
      es.onmessage = (e) => { try { setLive(JSON.parse(e.data)); } catch { /* ignore */ } };
    }
    return () => es?.close();
  }, [slug, date]);

  const release = useCallback((d) => {
    if (!d) return;
    api('/holds', { method: 'DELETE', body: { astrologer: slug, date: d, clientId: CID }, keepalive: true }).catch(() => {});
  }, [slug]);

  // Heartbeat keeps my slot yellow for others; release on leave.
  useEffect(() => {
    if (!mine) return undefined;
    const id = setInterval(() => {
      api('/holds', { method: 'POST', body: { astrologer: slug, date, time: mine, clientId: CID } }).catch(() => setMine(null));
    }, 30000);
    return () => clearInterval(id);
  }, [mine, slug, date]);
  useEffect(() => {
    const onHide = () => release(heldRef.current?.date);
    window.addEventListener('pagehide', onHide);
    return () => { window.removeEventListener('pagehide', onHide); onHide(); };
  }, [release]);

  // If my slot gets booked by someone else, drop it.
  useEffect(() => {
    if (mine && live.booked.includes(mine)) { setMine(null); setMsg('Sorry, someone just booked that slot. Please pick another.'); }
  }, [live, mine]);

  const pickDate = (d) => { release(heldRef.current?.date); heldRef.current = null; setMine(null); setMsg(''); setDate(d); };
  const pickBlock = (i) => { setBlock(i); };

  const pickSeat = async (time) => {
    setMsg('');
    setMine(time);
    try {
      await api('/holds', { method: 'POST', body: { astrologer: slug, date, time, clientId: CID } });
      heldRef.current = { date };
    } catch (e) { setMine(null); setMsg(e.message); }
  };

  const now = nowIST();
  const blockSlots = useMemo(() => slots.filter((s) => s.block === block), [slots, block]);
  const seatState = (t) => {
    if (live.booked.includes(t)) return 'booked';
    if (date < now.date || (date === now.date && t <= now.time)) return 'past';
    if (mine === t) return 'sel';
    const others = (live.viewing[t] || 0) - (mine === t ? 1 : 0);
    return others > 0 ? 'view' : 'free';
  };

  const submit = async (e) => {
    e.preventDefault();
    setMsg('');
    setBusy(true);
    try {
      if (pkg.is_custom) {
        await api('/enquiries', { method: 'POST', body: { kind: 'custom-package', name: form.name, phone: form.phone, message: form.concern, astrologer: slug } });
        setDone({ custom: true });
      } else {
        const b = await api('/bookings', { method: 'POST', body: { astrologer: slug, date, time: mine, packageCode: pkg.code, ...form, clientId: CID } });
        heldRef.current = null;
        setDone(b);
      }
    } catch (err) { setMsg(err.message); }
    setBusy(false);
  };

  if (astroErr) return <section className="sec"><div className="wrap"><p>Astrologer not found. <Link to="/astrologers">See all astrologers</Link></p></div></section>;
  if (!astro || !config || !packages) return <section className="sec"><div className="wrap"><p className="muted">Loading…</p></div></section>;

  if (done) {
    return (
      <section className="sec">
        <div className="wrap narrow">
          <div className="card done">
            <div className="done__tick" aria-hidden="true">✓</div>
            {done.custom ? (
              <>
                <h1>Request received</h1>
                <p>Our team will call you to arrange a custom package with {astro.name}.</p>
              </>
            ) : (
              <>
                <h1>Slot booked</h1>
                <p>Booking #{done.id}: <b>{done.astrologer}</b>, {fmtDate(done.date, { weekday: 'long', day: 'numeric', month: 'long' })} at <b>{fmtTime(done.time)}</b>.</p>
                <p>{done.package} · {rupees(done.amount)}. Payment is pending; our team will send you a payment link on WhatsApp.</p>
              </>
            )}
            <Link to="/" className="btn">Back to home</Link>
          </div>
        </div>
      </section>
    );
  }

  const canSubmit = pkg && (pkg.is_custom || mine);
  const hours = config.blockHours;

  return (
    <section className="sec book">
      <div className="wrap">
        <Link to="/astrologers" className="back">← All astrologers</Link>
        <div className="book__who">
          <Avatar name={astro.name} photo={astro.photo} size={56} />
          <div>
            <h1>Book your slot with {astro.name}</h1>
            <p className="muted">Pick a package, then choose a free slot.</p>
          </div>
        </div>

        <div className="pkgs" role="radiogroup" aria-label="Choose a package">
          {packages.map((p) => (
            <button key={p.code} type="button" role="radio" aria-checked={pkg?.code === p.code}
              className={'pkg' + (pkg?.code === p.code ? ' is-on' : '')} onClick={() => { setPkg(p); setMsg(''); }}>
              {p.badge && <span className="pkg__badge">{p.badge}</span>}
              <span className="pkg__price">{p.price ? rupees(p.price) : 'Custom'}</span>
              <span className="pkg__label">{p.label}</span>
              <span className="muted small">{p.duration}</span>
            </button>
          ))}
        </div>

        <div className="book__main">
          <div className="book__left">
            {pkg?.is_custom ? (
              <div className="card pad"><p>Custom packages are arranged with our team. Leave your details on the right and we’ll call you.</p></div>
            ) : (
              <>
                <p className="label">Date</p>
                <div className="pills">
                  {config.dates.map((d, i) => (
                    <button key={d} type="button" className={'pill' + (d === date ? ' is-on' : '')} onClick={() => pickDate(d)}>
                      {i === 0 ? 'Today' : fmtDate(d, { weekday: 'short' })}<small>{fmtDate(d, { day: 'numeric', month: 'short' })}</small>
                    </button>
                  ))}
                </div>
                <p className="label">Time block</p>
                <div className="pills">
                  {config.blockStarts.map((h, i) => (
                    <button key={h} type="button" className={'pill' + (i === block ? ' is-on' : '')} onClick={() => pickBlock(i)}>
                      {fmtHour(h)} – {fmtHour(h + hours)}
                    </button>
                  ))}
                </div>

                <div className="screen" aria-hidden="true">Consultation slots</div>
                {!pkg ? <p className="muted center">Choose a package to pick a slot.</p> : (
                  <div className="seats" aria-label="Slots">
                    {blockSlots.map((s) => {
                      const st = seatState(s.time);
                      const label = { booked: 'Booked', past: 'Time has passed', view: 'Someone else is looking at this slot', sel: 'Your pick', free: 'Available' }[st];
                      return (
                        <button key={s.time} type="button" className={'seat seat--' + st} disabled={st === 'booked' || st === 'past'}
                          onClick={() => pickSeat(s.time)} title={label} aria-label={`${fmtTime(s.time)}, ${label}`} aria-pressed={st === 'sel'}>
                          {fmtTime(s.time)}
                        </button>
                      );
                    })}
                  </div>
                )}
                <ul className="legend">
                  <li><i className="seat--free" />Available</li>
                  <li><i className="seat--view" />Someone is viewing</li>
                  <li><i className="seat--booked" />Booked</li>
                  <li><i className="seat--sel" />Your pick</li>
                </ul>
              </>
            )}
          </div>

          <aside className="card book__side">
            {pkg ? (
              <>
                <p className="side__title">{pkg.label} · {pkg.price ? rupees(pkg.price) : 'Custom'}</p>
                <ul className="benefits">
                  {pkg.benefits.map((b) => (
                    <li key={b.text} className={b.included ? 'yes' : 'no'}>
                      <span aria-hidden="true">{b.included ? '✓' : '✕'}</span>{b.text}{!b.included && <em> (not included)</em>}
                    </li>
                  ))}
                </ul>
              </>
            ) : <p className="muted">Select a package to see what’s included.</p>}

            <dl className="summary">
              <div><dt>Astrologer</dt><dd>{astro.name}</dd></div>
              {!pkg?.is_custom && <div><dt>Date</dt><dd>{date ? fmtDate(date) : '—'}</dd></div>}
              {!pkg?.is_custom && <div><dt>Time</dt><dd>{mine ? fmtTime(mine) : '—'}</dd></div>}
            </dl>

            <form onSubmit={submit} className="form" ref={formRef}>
              <input required placeholder="Your name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-label="Your name" />
              <input required type="tel" placeholder="Phone (WhatsApp)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} aria-label="Phone" />
              {!pkg?.is_custom && <input type="email" placeholder="Email (optional)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} aria-label="Email" />}
              <textarea rows={2} placeholder="What would you like to ask? (optional)" value={form.concern} onChange={(e) => setForm({ ...form, concern: e.target.value })} aria-label="Your question" />
              <button className="btn btn--block" disabled={!canSubmit || busy}>
                {busy ? 'Please wait…' : pkg?.is_custom ? 'Request a call back' : 'Confirm booking'}
              </button>
              <p className="err" role="status" aria-live="polite">{msg}</p>
            </form>
          </aside>
        </div>
      </div>

      {pkg && (pkg.is_custom || mine) && (
        <div className="book-bar" role="region" aria-label="Your selection">
          <div>
            <b>{pkg.price ? rupees(pkg.price) : 'Custom'}</b>
            <span>{pkg.is_custom ? 'Custom package' : `${fmtDate(date)} · ${fmtTime(mine)}`}</span>
          </div>
          <button type="button" className="btn" onClick={() => {
            const el = formRef.current;
            if (window.__lenis) window.__lenis.scrollTo(el, { offset: -90 });
            else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 90, behavior: 'smooth' });
            setTimeout(() => el.querySelector('input')?.focus({ preventScroll: true }), 700);
          }}>Continue</button>
        </div>
      )}
    </section>
  );
}
