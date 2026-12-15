// Seeds content taken from the current jeevaniti.com home page.
// Run: npm run seed   (safe to re-run; content tables are replaced, bookings/orders are kept)
const db = require('./db');
const J = JSON.stringify;

const astrologers = [
  {
    slug: 'acharya-mahesh-joshi', name: 'Acharya Mahesh Joshi', experience: 24, languages: 'Hindi, English',
    tags: ['Love Marriage', 'Marriage Delay', 'Relationship Compatibility', 'Kundli Milan'],
    topics: ['marriage', 'love', 'kundli', 'family'],
    bio: 'Guiding people through important life decisions for more than 24 years, especially marriage timing, compatibility and Kundli matching.',
    featured: 1,
  },
  {
    slug: 'acharya-dhanush-mishra', name: 'Acharya Dhanush Mishra', experience: 12, languages: 'Hindi, English, Sanskrit',
    tags: ['Career Growth', 'Business Decisions', 'Vastu Shastra', 'Face & Palm Reading'],
    topics: ['career', 'business', 'study', 'vastu', 'palm'],
    bio: 'Expert guidance in Vedic Astrology, Numerology, Vastu Shastra and Face Reading, to bring clarity on career, business and life decisions.',
    featured: 1,
  },
  {
    slug: 'manish-mishra', name: 'Manish Mishra', experience: 14, languages: 'Hindi, English',
    tags: ['Family Disputes', 'Health Concerns', 'Land & Property', 'Children & Education'],
    topics: ['family', 'health', 'land', 'study'],
    bio: 'A Vedic Astrology practitioner with 14 years of experience, offering traditional insights on family, health and property questions.',
    featured: 1,
  },
];

const products = [
  ['dhan-varsha-bracelet', 'Dhan Varsha Bracelet', 699, 1299, 'Multicoloured natural gemstone bracelet, a traditional symbol of prosperity.', 1],
  ['raksha-bracelet', 'Raksha Bracelet', 699, 1299, 'A traditional symbol of protection and positive intentions.', 1],
  ['raw-pyrite-bracelet', 'Raw Pyrite Bracelet', 599, 999, 'Golden metallic pyrite beads, associated with abundance.', 1],
  ['leo-zodiac-crystal-bracelet', 'Leo Zodiac Crystal Bracelet', 799, 1499, 'Crystal bracelet chosen for the Leo sign.', 1],
  ['1-mukhi-rudraksh', '1 Mukhi Rudraksh', 5999, 9999, 'Natural 1 Mukhi Rudraksha with authenticity card.', 0],
  ['5-mukhi-rudraksh', '5 Mukhi Rudraksh', 599, 2599, 'Natural 5 Mukhi Rudraksha bead.', 0],
  ['dhan-lakshmi-pyrite-combo', 'Dhan Lakshmi Pyrite Combo', 1499, 2196, 'Pyrite combo set for the home or workplace.', 0],
  ['7-horses-raw-pyrite-frame', '7 Horses on Raw Pyrite Frame', 545, 2599, 'Seven horses frame on raw pyrite.', 0],
  ['raw-pyrite-anklet-for-women', 'Raw Pyrite Anklet', 499, 999, 'Golden pyrite bead anklet with an adjustable chain.', 0],
  ['pyrite-tortoise-kachhua', 'Pyrite Tortoise (Kachhua)', 899, 1799, 'Metallic pyrite tortoise for home decor.', 0],
];

// From the current jeevaniti.com home page ("In their words" + "What our customers say").
// [name, city, text, rating, topic, date]
const quotes = [
  ['Ananya', 'Pune', 'I came in with a lot of questions before our wedding. The reading was calm and clear, and nothing felt rushed or pushed.', 5, 'Marriage & Kundli', null],
  ['Rohit', 'Bengaluru', 'The free Kundli was more detailed than I expected. It gave me a sensible place to start, and my order arrived well packed.', 5, 'Career', null],
  ['Meera', 'Jaipur', "What I valued most was the honesty. They explained what the chart shows and what it doesn't, in plain words.", 5, 'Health & Family', null],
  ['Kiran Nair', 'Jalandhar', "A great gift for a housewarming or a new shop opening. Gorgeous colour and a lovely shine, it looks great on the wrist. Totally worth the money. Shipping took about a week but it was packed safely.", 5, 'Product review', '29 Oct 2026'],
  ['Sachin Negi', 'Kanpur', "I bought this for myself to keep some positivity around me, and I'm happy with it. Dhanvarsha bracelet ka look graceful hai, na zyada bhaari na zyada plain. Highly recommend.", 5, 'Dhan Varsha Bracelet', '29 Oct 2026'],
  ['Kavita Arora', 'Thane', 'Been wearing it daily for a few weeks and it still looks new. Arrived in 3 days, packed neatly and safely.', 4, 'Product review', '28 Oct 2026'],
  ['Lakshmi Yadav', 'Lucknow', 'I wear it to the office every day and it has become my favourite piece. The colour is rich and the beads catch the light really well.', 4, 'Product review', '27 Oct 2026'],
  ['Sachin Kulkarni', 'Visakhapatnam', 'Got compliments on it the very first day I wore it. Great value for the price.', 4, 'Product review', '24 Oct 2026'],
  ['Shreya Pillai', 'Udaipur', 'Size is just right, not too tight and not loose. Chhote pouch mein achhe se wrap karke aaya, ekdum gift jaisa laga.', 5, 'Product review', '23 Oct 2026'],
];

// Video testimonials: add real video files to server/media and set video_url.
const videos = [
  ['Customer 1', '', null], ['Customer 2', '', null], ['Customer 3', '', null], ['Customer 4', '', null],
];

const team = [
  ['Founder', 'Founder, Jeevan Niti'],
  ['Acharya Mahesh Joshi', 'Vedic astrologer'],
  ['Acharya Dhanush Mishra', 'Vedic astrologer'],
  ['Manish Mishra', 'Vedic astrologer'],
  ['Support team', 'Customer care'],
];

const packages = [
  { code: 'p499', label: 'Starter', price: 499, duration: 'Duration to be confirmed',
    benefits: [{ text: 'One-on-one consultation', included: true }, { text: 'AI chat support', included: false }, { text: '10% off all products', included: false }] },
  { code: 'p999', label: 'Standard', price: 999, duration: '30-minute consultation', badge: 'Most popular',
    benefits: [{ text: '30-minute consultation', included: true }, { text: 'AI chat support', included: true }, { text: '10% off all products', included: true }] },
  { code: 'p1499', label: 'Premium', price: 1499, duration: 'Duration to be confirmed',
    benefits: [{ text: 'Extended consultation', included: true }, { text: 'Benefits to be confirmed', included: true }] },
  { code: 'custom', label: 'Custom', price: null, duration: 'Tailored to you', is_custom: 1,
    benefits: [{ text: 'Pricing and benefits arranged with our team', included: true }] },
];

const run = db.transaction(() => {
  db.exec('DELETE FROM holds; DELETE FROM astrologers WHERE id NOT IN (SELECT astrologer_id FROM bookings); DELETE FROM products; DELETE FROM testimonials; DELETE FROM team; DELETE FROM packages;');
  const ia = db.prepare(`INSERT INTO astrologers (slug,name,experience,languages,tags,topics,bio,featured,sort)
    VALUES (@slug,@name,@experience,@languages,@tags,@topics,@bio,@featured,@sort)
    ON CONFLICT(slug) DO UPDATE SET name=excluded.name, experience=excluded.experience, languages=excluded.languages,
      tags=excluded.tags, topics=excluded.topics, bio=excluded.bio, featured=excluded.featured, sort=excluded.sort`);
  astrologers.forEach((a, i) => ia.run({ ...a, tags: J(a.tags), topics: J(a.topics), sort: i }));
  const ip = db.prepare('INSERT INTO products (slug,title,price,compare_at,description,bestseller,sort) VALUES (?,?,?,?,?,?,?)');
  products.forEach((p, i) => ip.run(...p, i));
  const it = db.prepare('INSERT INTO testimonials (kind,name,place,text,rating,video_url,topic,date_label,sort) VALUES (?,?,?,?,?,?,?,?,?)');
  videos.forEach((v, i) => it.run('video', v[0], v[1], null, null, v[2], null, null, i));
  quotes.forEach((q, i) => it.run('quote', q[0], q[1], q[2], q[3], null, q[4], q[5], i));
  const im = db.prepare('INSERT INTO team (name,role,sort) VALUES (?,?,?)');
  team.forEach((t, i) => im.run(t[0], t[1], i));
  const ik = db.prepare('INSERT INTO packages (code,label,price,duration,badge,benefits,is_custom,sort) VALUES (?,?,?,?,?,?,?,?)');
  packages.forEach((k, i) => ik.run(k.code, k.label, k.price, k.duration, k.badge || null, J(k.benefits), k.is_custom || 0, i));
});

run();
console.log('Seeded:', db.prepare('SELECT COUNT(*) n FROM astrologers').get().n, 'astrologers,',
  db.prepare('SELECT COUNT(*) n FROM products').get().n, 'products');
