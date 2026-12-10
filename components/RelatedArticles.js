import Link from "next/link";

export default function RelatedArticles({ articles, title = "Related articles" }) {
  if (!articles?.length) return null;

  return (
    <section className="related-articles" aria-labelledby="related-title">
      <div>
        <p className="story-label">Keep planning</p>
        <h2 id="related-title">{title}</h2>
      </div>
      <div className="related-articles__grid">
        {articles.map((article) => (
          <article key={article.href}>
            <p>{article.label}</p>
            <h3><Link href={article.href} prefetch={false}>{article.title} <span aria-hidden="true">→</span></Link></h3>
          </article>
        ))}
      </div>
    </section>
  );
}
