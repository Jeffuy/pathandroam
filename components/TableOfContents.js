export default function TableOfContents({ items, title = "On this page" }) {
  if (!items?.length) return null;

  const sections = [];
  for (const item of items) {
    if (item.depth === 3 && sections.at(-1)?.item.depth === 2) {
      sections.at(-1).children.push(item);
    } else {
      sections.push({ item, children: [] });
    }
  }

  const links = (
    <nav aria-label={title} className="table-of-contents__links">
      <ol>
        {sections.map(({ item, children }) => (
          <li key={item.id}>
            <a href={`#${item.id}`}>{item.label}</a>
            {children.length > 0 && (
              <ol>{children.map((child) => <li key={child.id}><a href={`#${child.id}`}>{child.label}</a></li>)}</ol>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );

  return items.length > 6 ? (
    <details className="table-of-contents">
      <summary>{title}</summary>
      {links}
    </details>
  ) : (
    <div className="table-of-contents">
      <p className="table-of-contents__title">{title}</p>
      {links}
    </div>
  );
}
