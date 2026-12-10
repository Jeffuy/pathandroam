export default function PracticalInfoBlock({
  title = "Practical information",
  items = [],
  stops = [],
  titleId = "practical-info-title",
}) {
  if (!items.length && stops.length < 2) return null;

  return (
    <section className="practical-info" aria-labelledby={titleId}>
      <h2 id={titleId} className={stops.length > 1 ? "route-kicker" : undefined}>{title}</h2>
      {stops.length > 1 && (
        <ol className="route-stops" role="list" aria-label="Route stops">
          {stops.map((stop) => <li key={stop}>{stop}</li>)}
        </ol>
      )}
      {items.length > 0 && <dl>
        {items.map((item) => (
          <div key={item.label}>
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>}
    </section>
  );
}
