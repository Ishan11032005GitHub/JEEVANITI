const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const config = require('./config');
const db = require('./db');

const app = express();
app.use(cors());
app.use(express.json({ limit: '100kb' }));

// ---------- helpers ----------
const parse = (row, ...jsonCols) => {
  if (!row) return row;
  const out = { ...row };
  jsonCols.forEach((c) => { if (out[c] != null) out[c] = JSON.parse(out[c]); });
  return out;
};
const pad = (n) => String(n).padStart(2, '0');

function nowInTz() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: config.timezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).map((p) => [p.type, p.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

function allSlots() {
  const out = [];
  config.blockStarts.forEach((h, block) => {
    for (let m = 0; m < config.blockHours * 60; m += config.slotMinutes) {
      const t = h * 60 + m;
      out.push({ block, time: `${pad(Math.floor(t / 60) % 24)}:${pad(t % 60)}` });
    }
  });
  return out;
}

function bookableDates() {
  const { date } = nowInTz();
  const base = new Date(date + 'T00:00:00Z');
  return Array.from({ length: config.daysAhead }, (_, i) => {
    const d = new Date(base); d.setUTCDate(base.getUTCDate() + i);
    return d.toISOString().slice(0, 10);
  });
}

function isPast(date, time) {
  const now = nowInTz();
  return date < now.date || (date === now.date && time <= now.time);
}

const isValidSlot = (date, time) => bookableDates().includes(date) && allSlots().some((s) => s.time === time);
const astroBySlug = db.prepare('SELECT * FROM astrologers WHERE slug = ?');
const badRequest = (res, error, code = 400) => res.status(code).json({ error });

// ---------- content ----------
app.get('/api/config', (_req, res) => {
  // INTRO_VIDEO_URL (e.g. a CDN link) wins; otherwise server/media/intro.mp4 if present.
  const introVideo = process.env.INTRO_VIDEO_URL || (fs.existsSync(path.join(__dirname, 'media', 'intro.mp4')) ? '/media/intro.mp4' : null);
  res.json({
    blockStarts: config.blockStarts, blockHours: config.blockHours, slotMinutes: config.slotMinutes,
    dates: bookableDates(), holdSeconds: config.holdSeconds, verifiedLabel: config.verifiedLabel, introVideo,
  });
});

app.get('/api/astrologers', (req, res) => {
  let rows = db.prepare('SELECT * FROM astrologers ORDER BY sort').all().map((r) => parse(r, 'tags', 'topics'));
  if (req.query.featured) rows = rows.filter((r) => r.featured);
  res.json(rows);
});
app.get('/api/astrologers/:slug', (req, res) => {
  const a = parse(astroBySlug.get(req.params.slug), 'tags', 'topics');
  return a ? res.json(a) : badRequest(res, 'Astrologer not found', 404);
});

app.get('/api/products', (req, res) => {
  const sql = req.query.bestseller ? 'SELECT * FROM products WHERE bestseller = 1 ORDER BY sort LIMIT 4' : 'SELECT * FROM products ORDER BY sort';
  res.json(db.prepare(sql).all());
});
app.get('/api/products/:slug', (req, res) => {
  const p = db.prepare('SELECT * FROM products WHERE slug = ?').get(req.params.slug);
  return p ? res.json(p) : badRequest(res, 'Product not found', 404);
});

app.get('/api/testimonials', (_req, res) => {
  const rows = db.prepare('SELECT * FROM testimonials ORDER BY kind, sort').all();
  res.json({ videos: rows.filter((r) => r.kind === 'video' && r.video_url), quotes: rows.filter((r) => r.kind === 'quote') });
});
app.get('/api/team', (_req, res) => res.json(db.prepare('SELECT * FROM team ORDER BY sort').all()));
app.get('/api/packages', (_req, res) => res.json(db.prepare('SELECT * FROM packages ORDER BY sort').all().map((r) => parse(r, 'benefits'))));

// ---------- slots: live status ----------
const streams = new Map(); // "astroId|date" -> Set<res>

function slotStatus(astroId, date) {
  const booked = db.prepare('SELECT time FROM bookings WHERE astrologer_id = ? AND date = ?').all(astroId, date).map((r) => r.time);
  const viewing = {};
  db.prepare('SELECT time, COUNT(*) n FROM holds WHERE astrologer_id = ? AND date = ? AND expires_at > ? GROUP BY time')
    .all(astroId, date, Date.now()).forEach((r) => { viewing[r.time] = r.n; });
  return { booked, viewing };
}

function broadcast(astroId, date) {
  const set = streams.get(`${astroId}|${date}`);
  if (!set || !set.size) return;
  const payload = `data: ${JSON.stringify(slotStatus(astroId, date))}\n\n`;
  set.forEach((res) => res.write(payload));
}

app.get('/api/slots', (req, res) => {
  const a = astroBySlug.get(req.query.astrologer || '');
  if (!a) return badRequest(res, 'Unknown astrologer', 404);
  res.json({ slots: allSlots(), ...slotStatus(a.id, req.query.date) });
});

app.get('/api/slots/stream', (req, res) => {
  const a = astroBySlug.get(req.query.astrologer || '');
  if (!a) return badRequest(res, 'Unknown astrologer', 404);
  const key = `${a.id}|${req.query.date}`;
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.flushHeaders();
  res.write(`data: ${JSON.stringify(slotStatus(a.id, req.query.date))}\n\n`);
  if (!streams.has(key)) streams.set(key, new Set());
  streams.get(key).add(res);
  const ping = setInterval(() => res.write(': ping\n\n'), 25000);
  req.on('close', () => { clearInterval(ping); streams.get(key)?.delete(res); });
});

// Select (or keep alive) a slot -> others see it yellow. One hold per client per astrologer+date.
app.post('/api/holds', (req, res) => {
  const { astrologer, date, time, clientId } = req.body || {};
  const a = astroBySlug.get(astrologer || '');
  if (!a || !clientId || !isValidSlot(date, time) || isPast(date, time)) return badRequest(res, 'Invalid slot');
  if (db.prepare('SELECT 1 FROM bookings WHERE astrologer_id=? AND date=? AND time=?').get(a.id, date, time)) return badRequest(res, 'This slot was just booked', 409);
  const expiresAt = Date.now() + config.holdSeconds * 1000;
  db.prepare(`INSERT INTO holds (client_id, astrologer_id, date, time, expires_at) VALUES (?,?,?,?,?)
    ON CONFLICT(client_id, astrologer_id, date) DO UPDATE SET time=excluded.time, expires_at=excluded.expires_at`)
    .run(String(clientId).slice(0, 64), a.id, date, time, expiresAt);
  broadcast(a.id, date);
  res.json({ ok: true, expiresAt });
});

app.delete('/api/holds', (req, res) => {
  const { astrologer, date, clientId } = req.body || {};
  const a = astroBySlug.get(astrologer || '');
  if (!a) return res.json({ ok: true });
  db.prepare('DELETE FROM holds WHERE client_id=? AND astrologer_id=? AND date=?').run(String(clientId), a.id, date);
  broadcast(a.id, date);
  res.json({ ok: true });
});

// Expire stale holds and tell viewers.
setInterval(() => {
  const stale = db.prepare('SELECT DISTINCT astrologer_id, date FROM holds WHERE expires_at <= ?').all(Date.now());
  if (!stale.length) return;
  db.prepare('DELETE FROM holds WHERE expires_at <= ?').run(Date.now());
  stale.forEach((s) => broadcast(s.astrologer_id, s.date));
}, 10000).unref();

// ---------- bookings ----------
const phoneOk = (p) => /^[+\d][\d\s-]{7,15}$/.test(String(p || '').trim());

app.post('/api/bookings', (req, res) => {
  const { astrologer, date, time, packageCode, name, phone, email, concern, clientId } = req.body || {};
  const a = astroBySlug.get(astrologer || '');
  const pkg = db.prepare('SELECT * FROM packages WHERE code = ?').get(packageCode || '');
  if (!a) return badRequest(res, 'Choose an astrologer');
  if (!pkg || pkg.is_custom) return badRequest(res, 'Choose a package');
  if (!isValidSlot(date, time)) return badRequest(res, 'Choose a valid slot');
  if (isPast(date, time)) return badRequest(res, 'That time has passed. Please pick another slot.');
  if (!String(name || '').trim()) return badRequest(res, 'Please enter your name');
  if (!phoneOk(phone)) return badRequest(res, 'Please enter a valid phone number');
  try {
    const info = db.transaction(() => {
      const r = db.prepare(`INSERT INTO bookings (astrologer_id,date,time,package_code,amount,customer_name,phone,email,concern)
        VALUES (?,?,?,?,?,?,?,?,?)`).run(a.id, date, time, pkg.code, pkg.price, String(name).trim(), String(phone).trim(), email || null, concern || null);
      db.prepare('DELETE FROM holds WHERE astrologer_id=? AND date=? AND time=?').run(a.id, date, time);
      return r;
    })();
    broadcast(a.id, date);
    res.status(201).json({ id: info.lastInsertRowid, astrologer: a.name, date, time, package: pkg.label, amount: pkg.price, payment_status: 'pending' });
  } catch (e) {
    if (String(e.code).startsWith('SQLITE_CONSTRAINT')) return badRequest(res, 'Sorry, someone just booked this slot. Please pick another.', 409);
    throw e;
  }
});

// ---------- shop ----------
app.post('/api/orders', (req, res) => {
  const { items, name, phone, email, address } = req.body || {};
  if (!Array.isArray(items) || !items.length) return badRequest(res, 'Your cart is empty');
  if (!String(name || '').trim() || !phoneOk(phone) || !String(address || '').trim()) return badRequest(res, 'Please fill in name, phone and address');
  const get = db.prepare('SELECT slug, title, price FROM products WHERE slug = ?');
  const lines = items.map((i) => ({ p: get.get(i.slug), qty: Math.max(1, Math.min(10, parseInt(i.qty, 10) || 1)) })).filter((l) => l.p);
  if (!lines.length) return badRequest(res, 'Products not found');
  const total = lines.reduce((s, l) => s + l.p.price * l.qty, 0);
  const r = db.prepare('INSERT INTO orders (items,total,customer_name,phone,email,address) VALUES (?,?,?,?,?,?)')
    .run(JSON.stringify(lines.map((l) => ({ slug: l.p.slug, title: l.p.title, price: l.p.price, qty: l.qty }))), total, name.trim(), phone.trim(), email || null, address.trim());
  res.status(201).json({ id: r.lastInsertRowid, total, payment_status: 'pending' });
});

app.post('/api/enquiries', (req, res) => {
  const { kind, name, phone, message, astrologer } = req.body || {};
  if (!String(name || '').trim() || !phoneOk(phone)) return badRequest(res, 'Please enter your name and phone number');
  const r = db.prepare('INSERT INTO enquiries (kind,name,phone,message,astrologer) VALUES (?,?,?,?,?)')
    .run(String(kind || 'general').slice(0, 30), name.trim(), phone.trim(), message || null, astrologer || null);
  res.status(201).json({ id: r.lastInsertRowid });
});

// ---------- static ----------
app.use('/media', express.static(path.join(__dirname, 'media'), { maxAge: '1d' }));
const dist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(dist)) {
  // Hashed build files never change -> cache for a year. index.html must always be re-checked,
  // so a new deploy shows up on the next visit (no stale pages).
  app.use('/assets', express.static(path.join(dist, 'assets'), { immutable: true, maxAge: '1y' }));
  app.use(express.static(dist, { index: false, setHeaders: (res) => res.set('Cache-Control', 'no-cache') }));
  app.get(/^(?!\/api\/).*/, (_req, res) => { res.set('Cache-Control', 'no-cache'); res.sendFile(path.join(dist, 'index.html')); });
}

app.use((err, _req, res, _next) => { console.error(err); res.status(500).json({ error: 'Something went wrong' }); });

if (require.main === module) {
  if (!db.prepare('SELECT COUNT(*) n FROM astrologers').get().n) require('./seed');
  require('./astrologers').syncAstrologers(db);
  require('./team').syncTeam(db);
  app.listen(config.port, () => console.log(`Jeevan Niti API on http://localhost:${config.port}`));
}
module.exports = app;
