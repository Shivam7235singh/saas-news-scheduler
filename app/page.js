import { getDatabase } from '../lib/db.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export default async function Home() {
  let connected = false;
  let articleCount = 0;
  let runCount = 0;
  let articles = [];
  try {
    const db = await getDatabase();
    await db.command({ ping: 1 });
    [articleCount, runCount] = await Promise.all([
      db.collection('articles').countDocuments(), db.collection('runs').countDocuments()
    ]);
    const now = new Date();
    articles = await db.collection('articles').find({ publishedAt: { $gt: new Date(now.getTime() - 86400000), $lte: now } }).sort({ publishedAt: -1 }).limit(20).toArray();
    connected = true;
  } catch {
    connected = false;
  }
  return <main>
    <div className="eyebrow">NEWS WORKSPACE</div>
    <h1>SaaS &amp; Software News Monitor</h1>
    <p className="intro">Your workspace for collecting and delivering recent software news.</p>
    <section className="grid" aria-label="Workspace status">
      <article><span>Database</span><strong className={connected ? 'connected' : 'disconnected'}>{connected ? 'Connected' : 'Unavailable'}</strong></article>
      <article><span>Articles stored</span><strong>{connected ? articleCount : '—'}</strong></article>
      <article><span>Runs recorded</span><strong>{connected ? runCount : '—'}</strong></article>
      <article><span>Planned schedule</span><strong>Every 2 hours</strong></article>
    </section>
    <section className="note"><h2>Latest news</h2><p>Articles published within the last 24 hours.</p>
      <a href="/api/health">View application health</a></section>
    <section className="news-list" aria-label="Recent articles">
      {articles.length === 0 && <p className="intro">No recent articles stored yet. Run npm run collect to fetch news.</p>}
      {articles.map(article => <article key={article._id.toString()}>
        <span>{article.publisher} · {new Date(article.publishedAt).toISOString().replace('T', ' ').slice(0, 16)} UTC</span>
        <h3><a href={article.url} target="_blank" rel="noreferrer">{article.title} ↗</a></h3>
        <p>{article.excerpt}</p><small>{article.categories.join(' · ')}</small>
      </article>)}
    </section>
  </main>;
}
