export function SectionHead({ eyebrow, title, sub }) {
  return (
    <div className="shead">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2>{title}</h2>
      {sub && <p className="muted">{sub}</p>}
    </div>
  );
}
