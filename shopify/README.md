# Jeevan Niti – Shopify theme pieces

Home-page sections that bring the Render site's design to the Shopify theme.

- `sections/jv-cosmos.liquid` – cosmic hero (search, chips, rotating headline, 3D solar system, scroll zoom). Loads `assets/jv-hero.js` / `jv-hero.css` from jsDelivr (this repo, pinned commit) and `jv-motion.js` from the theme.
- `sections/jv-people.liquid` – "The people behind your perspective" team scroll.
- `sections/jv-story.liquid` – Our Story.
- `assets/jv-motion.js` – smooth scrolling (Lenis) and fade in/out on scroll, both directions.
- `assets/jv-site.css` – styles for the above.

Rebuild the hero bundle: `cd client && npx vite build -c vite.embed.config.js`, then minify and copy to `shopify/assets/`.
