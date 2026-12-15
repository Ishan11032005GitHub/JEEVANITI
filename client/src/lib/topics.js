// Search routing: the visitor's words (English, Hinglish or Hindi) -> a topic -> the astrologers who handle it.
export const TOPICS = {
  marriage: { label: 'Marriage', keywords: 'marriage, marry, married, wedding, shaadi, shadi, vivah, vivaah, rishta, manglik, mangal dosh, spouse, husband, wife, pati, patni, divorce, talaq, in-laws, sasural, matchmaking, शादी, विवाह, रिश्ता, पति, पत्नी, तलाक, मांगलिक' },
  love: { label: 'Relationship', keywords: 'love, relationship, girlfriend, boyfriend, gf, bf, breakup, break up, partner, my ex, crush, affair, extramarital, cheating, pyaar, pyar, prem, ishq, compatibility, प्यार, प्रेम, रिलेशनशिप, ब्रेकअप' },
  career: { label: 'Career', keywords: 'career, job, naukri, promotion, salary, interview, profession, work, office, boss, government job, sarkari, नौकरी, करियर' },
  business: { label: 'Business', keywords: 'business, vyapar, startup, money, finance, financial, hardship, debt, poverty, broke, arthik, paise, kharcha, karz, karza, income, wealth, dhan, aarthik, loan, profit, loss, investment, partnership, व्यापार, बिज़नेस, पैसा' },
  study: { label: 'Study', keywords: 'study, studies, exam, education, college, university, school, admission, result, marks, padhai, upsc, neet, jee, abroad, पढ़ाई, परीक्षा, शिक्षा' },
  health: { label: 'Health', keywords: 'health, illness, disease, sick, hospital, surgery, recovery, sehat, swasthya, bimari, स्वास्थ्य, बीमारी, सेहत' },
  family: { label: 'Family Issues', keywords: 'family, parents, mother, father, son, daughter, child, children, santan, gharelu, kalesh, jhagda, siblings, brother, sister, परिवार, संतान, झगड़ा' },
  land: { label: 'Land Dispute', keywords: 'land, property, zameen, jameen, plot, house, flat, court case, legal, dispute, vivad, inheritance, ज़मीन, जमीन, संपत्ति, प्रॉपर्टी, विवाद, कोर्ट' },
  vastu: { label: 'Vastu', keywords: 'vastu, vaastu, home direction, वास्तु' },
  palm: { label: 'Palm reading', keywords: 'palm, hast rekha, haath ki rekha, हस्तरेखा' },
  kundli: { label: 'Kundli', keywords: 'kundli, kundali, birth chart, horoscope, janam patri, कुंडली' },
};

// Suggestions under the search bar (from the brief)
export const CHIPS = ['marriage', 'love', 'career', 'study', 'health', 'family', 'land'];

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Best-matching topic key for a free-text question, or null. */
export function findTopic(text) {
  const q = (text || '').toLowerCase().trim();
  if (!q) return null;
  let best = null;
  let bestScore = 0;
  for (const [key, t] of Object.entries(TOPICS)) {
    let score = 0;
    for (let k of t.keywords.split(',')) {
      k = k.trim().toLowerCase();
      if (!k) continue;
      // Latin words match at a word start ("marriages" hits "marriage"); Devanagari matches anywhere.
      const hit = /^[\x00-\x7f]+$/.test(k) ? new RegExp('(^|[^a-z0-9])' + esc(k)).test(q) : q.includes(k);
      if (hit) score += 1 + k.length / 100;
    }
    if (score > bestScore) { bestScore = score; best = key; }
  }
  return best;
}
