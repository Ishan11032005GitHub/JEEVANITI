import test from "node:test";
import assert from "node:assert/strict";
import { routeQuery } from "../src/lib/route.js";

const products = [
  ["dhan-varsha-bracelet", "Dhan Varsha Bracelet"], ["raksha-bracelet", "Raksha Bracelet"], ["raw-pyrite-bracelet", "Raw Pyrite Bracelet"],
  ["leo-zodiac-crystal-bracelet", "Leo Zodiac Crystal Bracelet"], ["1-mukhi-rudraksh", "1 Mukhi Rudraksh"], ["5-mukhi-rudraksh", "5 Mukhi Rudraksh"],
  ["dhan-lakshmi-pyrite-combo", "Dhan Lakshmi Pyrite Combo"], ["7-horses-raw-pyrite-frame", "7 Horses on Raw Pyrite Frame"],
  ["raw-pyrite-anklet-for-women", "Raw Pyrite Anklet"], ["pyrite-tortoise-kachhua", "Pyrite Tortoise (Kachhua)"]
].map(([slug, title]) => ({ slug, title }));
const astrologers = [{ slug: "acharya-mahesh-joshi", name: "Acharya Mahesh Joshi" }, { slug: "acharya-dhanush-mishra", name: "Acharya Dhanush Mishra" }, { slug: "manish-mishra", name: "Manish Mishra" }];
const go = (q) => { const r = routeQuery(q, { products, astrologers }); return r.external ? `ext:${r.external}` : r.to.split("?")[0] + (r.topic ? `#${r.topic}` : ""); };

const cases = {
  // specific pages
  "free kundli": "/kundli", "meri kundli banao": "/kundli", "make my birth chart": "/kundli", "3d kundli": "/kundli", "janam kundli online": "/kundli", "कुंडली बनाओ": "/kundli",
  "kundli milan for marriage": "/astrologers#marriage", "kundli matching": "/astrologers#marriage",
  "5 mukhi rudraksha price": "/product/5-mukhi-rudraksh", "1 mukhi rudraksh": "/product/1-mukhi-rudraksh", "ek mukhi rudraksha chahiye": "/product/1-mukhi-rudraksh",
  "pyrite kachhua": "/product/pyrite-tortoise-kachhua", "tortoise for home": "/product/pyrite-tortoise-kachhua", "7 horses frame": "/product/7-horses-raw-pyrite-frame",
  "dhan varsha bracelet": "/product/dhan-varsha-bracelet", "pyrite anklet": "/product/raw-pyrite-anklet-for-women", "leo bracelet": "/product/leo-zodiac-crystal-bracelet",
  "rudraksha": "/shop", "buy bracelet": "/shop", "gemstones": "/shop", "pyrite products": "/shop", "रुद्राक्ष चाहिए": "/shop",
  "which gemstone should i wear": "/library/choosing-a-gemstone-what-to-know", "kaunsa ratna pehnu": "/library/choosing-a-gemstone-what-to-know",
  "how to read kundli first time": "/library/reading-your-kundli-for-the-first-time", "astrology articles": "/library",
  "about jeevan niti": "/our-story", "who are you": "/our-story", "company founder": "/our-story",
  "my cart": "/cart", "checkout": "/cart",
  "talk to drishti": "ext:drishti", "ai astrologer chat": "ext:drishti",
  "book mahesh joshi": "/book/acharya-mahesh-joshi", "manish ji se baat karni hai": "/book/manish-mishra", "dhanush mishra appointment": "/book/acharya-dhanush-mishra",
  // problems still go to the right astrologers
  "when will i get married": "/astrologers#marriage", "shaadi kab hogi": "/astrologers#marriage", "job nahi mil rahi": "/astrologers#career",
  "business loss ho raha hai": "/astrologers#business", "property dispute": "/astrologers#land", "consultation price for career": "/astrologers#career",
  "sade sati kya hota hai": "/astrologers#kundli", "my future": "/astrologers#kundli"
};

test("search queries go to the right page", () => {
  const wrong = Object.entries(cases).filter(([q, want]) => go(q) !== want).map(([q, want]) => `${q} -> ${go(q)} (want ${want})`);
  assert.deepEqual(wrong, []);
});
