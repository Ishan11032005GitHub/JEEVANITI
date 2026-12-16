// Astrologer profiles (as on the live Jeevan Niti site). Re-synced on every server start; bookings are kept.
// reviews = number of consultations; rating NULL hides the stars. topics drive search routing.
const astrologers = [
  {
    slug: 'acharya-mahesh-joshi', name: 'Acharya Mahesh Joshi', photo: 'https://cdn.shopify.com/s/files/1/0814/2992/1941/files/jv-astro-acharya-mahesh-joshi.jpg?v=1797442520',
    rating: 4.5, reviews: 150000, experience: 24, languages: 'Hindi, English',
    tags: ['Life Guidance', 'Career & Job', 'Business', 'Love Marriage', 'Kundli Milan'],
    topics: ['marriage', 'love', 'kundli', 'family', 'career', 'business'],
    bio: 'Guiding people through important life decisions for more than 24 years.',
    featured: 1,
  },
  {
    slug: 'acharya-dhanush-mishra', name: 'Acharya Dhanush Mishra', photo: 'https://cdn.shopify.com/s/files/1/0814/2992/1941/files/c2adab45-a49a-4c13-ac65-feb9bf12f821.webp?v=1797442522',
    rating: 4.5, reviews: 10000, experience: 12, languages: 'Hindi, English, Sanskrit',
    tags: ['Vedic Astrology', 'Vastu Consultation', 'Kundli Analysis', 'Numerology', 'Face Reading', 'Career Growth', 'Business Decisions'],
    topics: ['career', 'business', 'study', 'vastu', 'palm', 'kundli'],
    bio: 'Acharya Dhanush Mishra offers guidance in Vedic Astrology, Numerology, Vastu Shastra, and Face Reading, helping individuals understand planetary influences, personality traits, and life challenges while gaining clarity in career, relationships, family, and personal growth through traditional wisdom.',
    featured: 1,
  },
  {
    slug: 'manish-mishra', name: 'Manish Mishra', photo: 'https://cdn.shopify.com/s/files/1/0814/2992/1941/files/jv-astro-manish-mishra.jpg?v=1797442520',
    rating: null, reviews: 12000, experience: 14, languages: 'Hindi, English',
    tags: ['Vedic Astrology'],
    topics: ['family', 'health', 'land', 'study'],
    bio: 'Manish Mishra is a Vedic Astrology practitioner with 14–15 years of experience, offering traditional astrological insights to help individuals explore life’s questions and gain clarity on important decisions.',
    featured: 1,
  },
];

function syncAstrologers(db) {
  const up = db.prepare(`INSERT INTO astrologers (slug,name,photo,rating,reviews,experience,languages,tags,topics,bio,featured,sort)
    VALUES (@slug,@name,@photo,@rating,@reviews,@experience,@languages,@tags,@topics,@bio,@featured,@sort)
    ON CONFLICT(slug) DO UPDATE SET name=excluded.name, photo=excluded.photo, rating=excluded.rating, reviews=excluded.reviews,
      experience=excluded.experience, languages=excluded.languages, tags=excluded.tags, topics=excluded.topics,
      bio=excluded.bio, featured=excluded.featured, sort=excluded.sort`);
  db.transaction(() => astrologers.forEach((a, i) => up.run({ ...a, tags: JSON.stringify(a.tags), topics: JSON.stringify(a.topics), sort: i })))();
}

module.exports = { astrologers, syncAstrologers };
