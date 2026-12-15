// Vedic birth chart (Kundli) from real planetary positions.
// Positions come from astronomy-engine (VSOP87 / ELP); sidereal zodiac with Lahiri ayanamsa;
// whole-sign houses counted from the Lagna (ascendant) sign.
import * as A from 'astronomy-engine';

export const RASHIS = [
  ['Mesh', 'Aries'], ['Vrishabh', 'Taurus'], ['Mithun', 'Gemini'], ['Kark', 'Cancer'],
  ['Simha', 'Leo'], ['Kanya', 'Virgo'], ['Tula', 'Libra'], ['Vrishchik', 'Scorpio'],
  ['Dhanu', 'Sagittarius'], ['Makar', 'Capricorn'], ['Kumbh', 'Aquarius'], ['Meen', 'Pisces'],
];

export const NAKSHATRAS = ['Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha',
  'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'];

// Grahas in Kundli order. body = astronomy-engine body (null for the lunar nodes).
export const GRAHAS = [
  { key: 'sun', name: 'Surya', en: 'Sun', short: 'Su', body: A.Body.Sun, color: '#F2A93B' },
  { key: 'moon', name: 'Chandra', en: 'Moon', short: 'Mo', body: A.Body.Moon, color: '#D9D7E8' },
  { key: 'mars', name: 'Mangal', en: 'Mars', short: 'Ma', body: A.Body.Mars, color: '#D2553A' },
  { key: 'mercury', name: 'Budh', en: 'Mercury', short: 'Me', body: A.Body.Mercury, color: '#5FB37A' },
  { key: 'jupiter', name: 'Guru', en: 'Jupiter', short: 'Ju', body: A.Body.Jupiter, color: '#E8B84A' },
  { key: 'venus', name: 'Shukra', en: 'Venus', short: 'Ve', body: A.Body.Venus, color: '#F1E3C6' },
  { key: 'saturn', name: 'Shani', en: 'Saturn', short: 'Sa', body: A.Body.Saturn, color: '#7C88B8' },
  { key: 'rahu', name: 'Rahu', en: 'North node', short: 'Ra', body: null, color: '#9B7FD1' },
  { key: 'ketu', name: 'Ketu', en: 'South node', short: 'Ke', body: null, color: '#B58AA0' },
];

const norm = (d) => ((d % 360) + 360) % 360;
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;

/** Lahiri (Chitrapaksha) ayanamsa, degrees. Good to about 1 arc-minute for 1900–2100. */
export function lahiri(time) {
  const T = time.tt / 36525; // Julian centuries from J2000
  return 23.85306 + 1.39722 * T + 0.00018 * T * T;
}

const obliquity = (time) => 23.4392911 - 0.0130042 * (time.tt / 36525);

function tropicalLongitude(body, time) {
  if (body === A.Body.Moon) return A.EclipticGeoMoon(time).lon;
  return A.Ecliptic(A.GeoVector(body, time, true)).elon;
}

/** Mean lunar node (Rahu), tropical degrees. */
function meanNode(time) {
  const T = time.tt / 36525;
  return norm(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T);
}

/** Tropical ascendant for a time and place. */
function ascendant(time, lat, lon) {
  const lst = norm(A.SiderealTime(time) * 15 + lon); // local apparent sidereal time, degrees
  const e = rad(obliquity(time));
  const L = rad(lst);
  return norm(deg(Math.atan2(Math.cos(L), -(Math.sin(L) * Math.cos(e) + Math.tan(rad(lat)) * Math.sin(e)))));
}

function describe(sid) {
  const sign = Math.floor(sid / 30);
  const inSign = sid - sign * 30;
  const nk = Math.floor(sid / (360 / 27));
  const pada = Math.floor((sid % (360 / 27)) / (360 / 108)) + 1;
  return { sid, sign, deg: inSign, nakshatra: NAKSHATRAS[nk], pada };
}

export const fmtDeg = (d) => { const D = Math.floor(d); const M = Math.floor((d - D) * 60); return `${D}° ${String(M).padStart(2, '0')}′`; };

/**
 * @param {{date:string, time:string, tzMinutes:number, lat:number, lon:number}} b
 *   date 'YYYY-MM-DD', time 'HH:MM' local, tzMinutes = UTC offset in minutes (IST = 330)
 */
export function computeKundli(b) {
  const [y, m, d] = b.date.split('-').map(Number);
  const [hh, mm] = b.time.split(':').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d, hh, mm) - b.tzMinutes * 60000);
  const time = A.MakeTime(utc);
  const later = A.MakeTime(new Date(utc.getTime() + 86400000));
  const ayan = lahiri(time);

  const ascTrop = ascendant(time, b.lat, b.lon);
  const lagna = describe(norm(ascTrop - ayan));
  lagna.tropical = ascTrop;

  const grahas = GRAHAS.map((g) => {
    let trop;
    let retro = false;
    if (g.key === 'rahu') trop = meanNode(time);
    else if (g.key === 'ketu') trop = norm(meanNode(time) + 180);
    else {
      trop = tropicalLongitude(g.body, time);
      if (!['sun', 'moon'].includes(g.key)) {
        const next = tropicalLongitude(g.body, later);
        retro = norm(next - trop) > 180; // moving backwards
      }
    }
    if (g.key === 'rahu' || g.key === 'ketu') retro = true; // nodes always move backwards
    const info = describe(norm(trop - ayan));
    return { ...g, body: undefined, tropical: trop, retro, ...info, house: ((info.sign - lagna.sign + 12) % 12) + 1 };
  });

  // Heliocentric positions (AU, ecliptic plane) for the 3D solar-system view.
  const eps = rad(obliquity(time));
  const toEcl = (v) => ({ x: v.x, y: v.y * Math.cos(eps) + v.z * Math.sin(eps), z: -v.y * Math.sin(eps) + v.z * Math.cos(eps) });
  const helio = {};
  [['mercury', A.Body.Mercury], ['venus', A.Body.Venus], ['earth', A.Body.Earth], ['mars', A.Body.Mars],
    ['jupiter', A.Body.Jupiter], ['saturn', A.Body.Saturn]].forEach(([k, body]) => { helio[k] = toEcl(A.HelioVector(body, time)); });

  return { utc, ayanamsa: ayan, lagna, grahas, helio, moonSign: grahas[1].sign };
}

// A few places so no external lookup is needed. lat, lon, UTC offset in minutes.
export const PLACES = [
  ['Delhi', 28.6139, 77.209, 330], ['Mumbai', 19.076, 72.8777, 330], ['Kolkata', 22.5726, 88.3639, 330],
  ['Chennai', 13.0827, 80.2707, 330], ['Bengaluru', 12.9716, 77.5946, 330], ['Hyderabad', 17.385, 78.4867, 330],
  ['Pune', 18.5204, 73.8567, 330], ['Ahmedabad', 23.0225, 72.5714, 330], ['Jaipur', 26.9124, 75.7873, 330],
  ['Lucknow', 26.8467, 80.9462, 330], ['Kanpur', 26.4499, 80.3319, 330], ['Varanasi', 25.3176, 82.9739, 330],
  ['Patna', 25.5941, 85.1376, 330], ['Bhopal', 23.2599, 77.4126, 330], ['Indore', 22.7196, 75.8577, 330],
  ['Nagpur', 21.1458, 79.0882, 330], ['Chandigarh', 30.7333, 76.7794, 330], ['Amritsar', 31.634, 74.8723, 330],
  ['Dehradun', 30.3165, 78.0322, 330], ['Haridwar', 29.9457, 78.1642, 330], ['Agra', 27.1767, 78.0081, 330],
  ['Surat', 21.1702, 72.8311, 330], ['Vadodara', 22.3072, 73.1812, 330], ['Udaipur', 24.5854, 73.7125, 330],
  ['Jodhpur', 26.2389, 73.0243, 330], ['Raipur', 21.2514, 81.6296, 330], ['Ranchi', 23.3441, 85.3096, 330],
  ['Bhubaneswar', 20.2961, 85.8245, 330], ['Guwahati', 26.1445, 91.7362, 330], ['Kochi', 9.9312, 76.2673, 330],
  ['Thiruvananthapuram', 8.5241, 76.9366, 330], ['Coimbatore', 11.0168, 76.9558, 330], ['Madurai', 9.9252, 78.1198, 330],
  ['Visakhapatnam', 17.6868, 83.2185, 330], ['Vijayawada', 16.5062, 80.648, 330], ['Mysuru', 12.2958, 76.6394, 330],
  ['Goa (Panaji)', 15.4909, 73.8278, 330], ['Srinagar', 34.0837, 74.7973, 330], ['Jammu', 32.7266, 74.857, 330],
  ['Shimla', 31.1048, 77.1734, 330], ['Kathmandu', 27.7172, 85.324, 345], ['Dubai', 25.2048, 55.2708, 240],
  ['London', 51.5074, -0.1278, 0], ['New York', 40.7128, -74.006, -300], ['Singapore', 1.3521, 103.8198, 480],
];

// ---------- place lookup (no latitude/longitude typing needed) ----------
/** UTC offset in minutes for an IANA time zone at a local date+time (handles historical rules & DST). */
export function tzOffsetMinutes(timeZone, date, time) {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const asUTC = Date.UTC(y, m - 1, d, hh, mm);
  const fmt = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  const offsetAt = (ms) => {
    const p = Object.fromEntries(fmt.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
    return (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute) - ms) / 60000;
  };
  let off = offsetAt(asUTC);
  off = offsetAt(asUTC - off * 60000); // second pass settles DST edges
  return Math.round(off);
}

/** Built-in cities first (instant), then a worldwide lookup (Open-Meteo geocoding, free, no key). */
export async function searchPlaces(q, signal) {
  const query = q.trim().toLowerCase();
  if (query.length < 2) return [];
  const local = PLACES.filter((p) => p[0].toLowerCase().startsWith(query)).slice(0, 5)
    .map((p) => ({ label: p[0], detail: p[3] === 330 ? 'India' : '', lat: p[1], lon: p[2], fixedTz: p[3] }));
  let remote = [];
  try {
    const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q.trim())}&count=7&language=en&format=json`, { signal });
    const j = await r.json();
    remote = (j.results || []).filter((x) => x.timezone).map((x) => ({
      label: x.name, detail: [x.admin1, x.country].filter(Boolean).join(', '), lat: x.latitude, lon: x.longitude, timezone: x.timezone,
    }));
  } catch { /* offline: built-in list still works */ }
  const seen = new Set(local.map((p) => p.label.toLowerCase()));
  return [...local, ...remote.filter((p) => !(seen.has(p.label.toLowerCase()) && p.detail.includes('India')))].slice(0, 8);
}
