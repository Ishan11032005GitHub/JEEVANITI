// Search routing: the visitor's words (English, Hinglish or Hindi) -> a topic -> the astrologers who handle it.
export const TOPICS = {
  marriage: { label: 'Marriage', keywords: 'marriage, marry, married, wedding, shaadi, shadi, vivah, vivaah, rishta, manglik, mangal dosh, spouse, husband, wife, pati, patni, divorce, talaq, in-laws, sasural, matchmaking, शादी, विवाह, रिश्ता, पति, पत्नी, तलाक, मांगलिक, engage, engagement, bride, groom, bahu, damad, remarry, second marriage, late marriage, delay in marriage, single, alliance, kundli milan, gun milan, sasuraal, arranged' },
  love: { label: 'Relationship', keywords: 'love, relationship, girlfriend, boyfriend, gf, bf, breakup, break up, partner, my ex, crush, affair, extramarital, cheating, pyaar, pyar, prem, ishq, compatibility, प्यार, प्रेम, रिलेशनशिप, ब्रेकअप, ex, my ex back, ex back, lover, dating, heartbreak, trust issue, breakup, one sided, patch up, situationship, loneliness, lonely, soulmate, bewafa, dhokha, judai, saathi' },
  career: { label: 'Career', keywords: 'career, job, naukri, promotion, salary, interview, profession, work, office, boss, government job, sarkari, नौकरी, करियर, unemployed, jobless, fired, laid off, resign, switch, abroad job, foreign, foreign settlement, settle abroad, visa, relocation, transfer, increment, growth, stuck, bekaar, berozgar, rozgar, kaam, workplace, colleague, appraisal, offer' },
  business: { label: 'Business', keywords: 'business, vyapar, startup, money, finance, financial, hardship, debt, poverty, broke, arthik, paise, kharcha, karz, karza, income, wealth, dhan, aarthik, loan, profit, loss, investment, partnership, व्यापार, बिज़नेस, पैसा, financial hardship, financial problem, financial crisis, money problem, money issue, no money, short of money, cash, debt, kaafi karz, bankrupt, bankruptcy, shop, dukaan, dukan, trade, sales, customer, clients, stock market, trading, shares, lottery, gambling, savings, rich, poor, garibi, dikkat, paisa nahi, income, expenses, emi, tax, fund, funding, wealth, lakshmi, daridra, financial, hardship, struggle, ghata, nuksaan' },
  study: { label: 'Study', keywords: 'study, studies, exam, education, college, university, school, admission, result, marks, padhai, upsc, neet, jee, abroad, पढ़ाई, परीक्षा, शिक्षा, student, class, board, neet, ias, ca, mba, gate, cat, concentration, focus, study abroad, scholarship, degree, course, fail, backlog, topper, teacher' },
  health: { label: 'Health', keywords: 'neend, nind, sleepless, health, illness, disease, sick, hospital, surgery, recovery, sehat, swasthya, bimari, स्वास्थ्य, बीमारी, सेहत, pain, anxiety, depression, depressed, stress, tension, sleep, insomnia, mental, cancer, diabetes, bp, pregnancy, fertility, accident, treatment, doctor, medicine, weak, tired, addiction, thakan, dard, chinta, dar, fear, panic, mind, peace, sad, udaas' },
  family: { label: 'Family Issues', keywords: 'family, parents, mother, father, son, daughter, child, children, santan, gharelu, kalesh, jhagda, siblings, brother, sister, परिवार, संतान, झगड़ा, home, ghar, in laws, relatives, rishtedar, inheritance dispute, elder, grandfather, grandmother, baby, kid, adopt, conceive, no child, pregnant, bachcha, beta, beti, maa, papa, bhai, behen, tension at home, domestic, ghar mein' },
  land: { label: 'Land Dispute', keywords: 'land, property, zameen, jameen, plot, house, flat, court case, legal, dispute, vivad, inheritance, ज़मीन, जमीन, संपत्ति, प्रॉपर्टी, विवाद, कोर्ट, builder, rent, tenant, lease, registry, mutation, encroachment, fir, police, case, lawyer, advocate, litigation, court, judge, will, vasiyat, mukadma, property dispute, buy house, sell house, construction, bhoomi, makaan' },
  vastu: { label: 'Vastu', keywords: 'vastu, vaastu, home direction, वास्तु, direction, north, south, east, west, entrance, main door, kitchen, bedroom, pooja room, toilet, office vastu, shop vastu, home vastu, remedy for house, positive energy, negative energy, vaastu dosh, plant, mirror' },
  palm: { label: 'Palm reading', keywords: 'palm, hast rekha, haath ki rekha, हस्तरेखा, hand, lines, rekha, palmistry, fingers, haath' },
  kundli: { label: 'Kundli', keywords: 'kundli, kundali, birth chart, horoscope, janam patri, कुंडली, janam kundli, birth details, date of birth, dob, time of birth, janmpatri, rashi, lagna, nakshatra, dasha, mahadasha, sade sati, shani, rahu, ketu, mangal, planet, graha, transit, gochar, predict, prediction, future, bhavishya, fortune, luck, kismat, destiny, zodiac, sun sign, moon sign, panchang, general reading, overall, life' },
};

// Suggestions under the search bar (from the brief)
export const CHIPS = ['marriage', 'love', 'career', 'study', 'health', 'family', 'land'];

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Edit distance <= 1 (typos like "carrer", "maraige").
const lev = (a, b) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
};
const near = (a, b) => lev(a, b) <= (Math.min(a.length, b.length) >= 7 ? 2 : 1);
const KEYSETS = Object.fromEntries(Object.entries(TOPICS).map(([key, t]) => [key, t.keywords.split(',').map((k) => k.trim().toLowerCase()).filter(Boolean)]));
const PRIMARY = ['marriage', 'love', 'career', 'business', 'study', 'health', 'family', 'land', 'vastu'];

/**
 * Most relevant topic key for ANY free-text question. Never returns null for non-empty text:
 * exact/phrase hits first, then typo-tolerant word matches, then a general-reading fallback (kundli).
 */
export function findTopic(text) {
  const q = (text || '').toLowerCase().trim();
  if (!q) return null;
  const words = q.split(/[^a-z0-9\u0900-\u097f]+/).filter(Boolean);
  let best = null;
  let bestScore = 0;
  for (const [key, list] of Object.entries(KEYSETS)) {
    let score = 0;
    for (const k of list) {
      const latin = /^[\x00-\x7f]+$/.test(k);
      // Latin keywords match at a word start ("marriages" hits "marriage"); Devanagari matches anywhere.
      const hit = latin ? new RegExp('(^|[^a-z0-9])' + esc(k) + (k.length <= 3 ? '($|[^a-z0-9])' : '')).test(q) : q.includes(k);
      if (hit) { score += 1 + k.length / 100 + (k.includes(' ') ? 1 : 0); continue; }
      if (latin && !k.includes(' ') && k.length >= 5 && words.some((w) => w.length >= 5 && near(w, k))) score += 0.6;
    }
    if (score > bestScore) { bestScore = score; best = key; }
  }
  return best || 'kundli';
}
