import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../lib/api';
import { TOPICS, findTopic } from '../lib/topics';

// Dristi (beta): understands the topic of a question and points to the right astrologer.
// It does not give readings. Swap reply() for a call to your Dristi AI backend when it is ready.
export default function Dristi() {
  const [astros] = useApi('/astrologers');
  const [msgs, setMsgs] = useState([{ from: 'bot', text: 'Namaste! I’m Dristi. Tell me what’s on your mind (marriage, career, family, health or anything else) and I’ll point you to the right astrologer.' }]);
  const [text, setText] = useState('');
  const end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [msgs]);

  const reply = (q) => {
    const topic = findTopic(q);
    if (!topic) return { from: 'bot', text: 'I want to make sure I send you to the right person. Is this about marriage, a relationship, career, business, studies, health, family or property?' };
    const list = (astros || []).filter((a) => a.topics.includes(topic));
    return { from: 'bot', topic, list, text: `This sounds like a ${TOPICS[topic].label.toLowerCase()} question. ${list.length ? 'These astrologers specialise in it:' : 'Any of our astrologers can help.'}` };
  };

  const send = (e) => {
    e.preventDefault();
    const q = text.trim();
    if (!q) return;
    setMsgs((m) => [...m, { from: 'me', text: q }, reply(q)]);
    setText('');
  };

  return (
    <section className="sec">
      <div className="wrap narrow">
        <h1>Talk to Dristi AI <span className="beta">beta</span></h1>
        <p className="muted">Dristi helps you understand your situation and find the right astrologer. It does not replace a consultation.</p>
        <div className="chat card" data-lenis-prevent>
          {msgs.map((m, i) => (
            <div key={i} className={'bubble bubble--' + m.from}>
              <p>{m.text}</p>
              {m.list?.length > 0 && (
                <ul>{m.list.map((a) => <li key={a.slug}><b>{a.name}</b> · {a.experience} yrs · <Link to={`/book/${a.slug}`}>Book a slot</Link></li>)}</ul>
              )}
              {m.topic && <Link to={`/astrologers?topic=${m.topic}`} className="small">See all {TOPICS[m.topic].label} astrologers →</Link>}
            </div>
          ))}
          <div ref={end} />
        </div>
        <form className="chat__form" onSubmit={send}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your question…" aria-label="Your question" />
          <button className="btn">Send</button>
        </form>
      </div>
    </section>
  );
}
