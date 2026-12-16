import { Link } from 'react-router-dom';

export function StoryBody() {
  return (
    <div className="wrap narrow prose">
      <h2>Astronomy-accurate. Tradition-rooted.</h2>
      <p>Every Kundli we prepare uses precise astronomical data: exact planetary positions, your birth time, and your birth place. The interpretation draws on classical Vedic texts, applied by trained practitioners. We are open about what astrology is: a time-tested framework for reflection and decision-making, not laboratory science.</p>

      <h2>Guided by qualified astrologers</h2>
      <p>Our astrologers have formal training in Jyotish and years of consultation experience. They explain the reasoning behind every reading, so you understand your chart instead of just being handed predictions.</p>

      <h2>Practical guidance you can act on</h2>
      <p>A reading should leave you with something useful. Our astrologers focus on:</p>
      <ul>
        <li><b>Timing:</b> understanding dasha periods and transits so you can plan career moves, marriage, or big decisions with more awareness</li>
        <li><b>Self-understanding:</b> clarity on your strengths, patterns, and challenges</li>
        <li><b>Simple, doable suggestions:</b> routines, mantras, habits, and, only where relevant, a gemstone or rudraksha, never as a guaranteed fix</li>
      </ul>

      <h2>Honesty first</h2>
      <p>We never use fear to sell. We will not tell you a product will change your fate. If your question is better answered by your chart, a conversation, or a doctor, a lawyer, or a financial advisor, we will say so. Every product is described plainly, with its certificate wherever one is included.</p>

      <h2>What we offer today</h2>
      <ul>
        <li><Link to="/kundli">A free Kundli</Link></li>
        <li>A daily horoscope for your Moon sign</li>
        <li><Link to="/astrologers">Consultations with our astrologers</Link></li>
        <li><Link to="/shop">A small, carefully chosen store of rudraksha and crystals</Link></li>
      </ul>
    </div>
  );
}

export const STORY_INTRO = 'Jeevan Niti means the principles of a life well lived. We started Jeevaniti because we believed Vedic astrology deserved a more thoughtful, modern approach: precise in its calculations, clear in its language, and practical in its guidance.';

export default function OurStory() {
  return (
    <>
      <section className="sec page-hero">
        <div className="wrap narrow center">
          <h1>Jeevaniti – Our Story</h1>
          <p className="lead muted">{STORY_INTRO}</p>
        </div>
      </section>

      <section className="sec sec--cream">
        <StoryBody />
      </section>
    </>
  );
}
