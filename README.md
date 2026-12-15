# Jeevan Niti: React + Node + SQLite

A standalone version of jeevaniti.com with every change from the "Website Changes Required" brief. No Shopify.

## Run it (Windows, Mac or Linux)
Needs **Node.js 20 or 22 LTS** (nodejs.org). The database driver (`better-sqlite3`) downloads a ready-made binary for LTS versions. If `npm install` fails while compiling it, switch to the current LTS and run the install again.

```bash
npm run install:all     # installs server + client
npm run seed            # creates the database with the astrologers, products and reviews
```

**Development:** use two terminals.
```bash
npm run dev:server      # API on http://localhost:4000
npm run dev:client      # site on http://localhost:5173
```

**Production:** one process serves both the site and the API.
```bash
npm run build
npm start               # http://localhost:4000
```

## What's in it (mapped to the brief)
| Brief | Where |
|---|---|
| No ad bar; Our Astrologers before products; "Talk to Dristi AI" button; no Services in footer | `client/src/components/Layout.jsx` |
| Search like Google's: typed question → right astrologer (English, Hinglish, Hindi) | `SearchHero.jsx`, `lib/topics.js` |
| Voice search (English/Hindi) and photo search (palm / Kundli) | `SearchHero.jsx` |
| Silent looping intro video in the hero | put **`server/media/intro.mp4`** in place; it appears automatically |
| Founder/team/astrologer photo slider (5 on desktop) | `Bits.jsx → PhotoSlider`, `team` table |
| Our Most Loved Astrologers: verified label, rating, experience, 4 tags, intro, 4 time blocks, Book Your Slot | `Bits.jsx → AstrologerCard` |
| What People Say (video + written) | `Testimonials`; add `video_url` rows to show videos |
| Bestsellers (4) | products with `bestseller = 1` |
| Still Not Sure → Talk to Dristi | `DristiCTA`, `/dristi` page |
| Booking screen laid out like cinema seat booking: ₹499 / ₹999 / ₹1,499 / Custom, ✓/✕ benefits, dates, time blocks | `pages/Booking.jsx` |
| Red = booked, yellow = someone viewing (live), white = free | holds + Server-Sent Events in `server/index.js` |
| No double booking | `UNIQUE (astrologer_id, date, time)` in the `bookings` table. Tested: 3 simultaneous requests, 1 booking |

## Database (SQLite file `server/data/jeevaniti.db`)
Tables: `astrologers`, `products`, `testimonials`, `team`, `packages`, `holds`, `bookings`, `orders`, `enquiries`.
Edit content in `server/seed.js` and re-run `npm run seed` (bookings and orders are kept), or open the file with **DB Browser for SQLite**.
Photos: put files in `server/media/` and set the `photo` / `image` column to `/media/<file>`.
To switch to Postgres later, the schema in `server/db.js` maps 1:1.

## Not done yet
- **Payments:** bookings and orders are saved with `payment_status = 'pending'`. Plug Razorpay into `POST /api/bookings` and `POST /api/orders`.
- **Dristi AI** is a guided helper (it finds the topic and suggests astrologers). Replace `reply()` in `pages/Dristi.jsx` with your real Dristi AI API.
- **Admin screen:** view bookings and orders in the database for now.
- Still to confirm from the brief: the verified label wording, exact timings, slot length, and the ₹499 / ₹1,499 / Custom details. All are settings or seed data.
- Placeholder content: product art, team photos, WhatsApp number and email in the footer.
