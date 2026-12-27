import { getDatabase, closeDatabase } from '../lib/db.js';

try {
  const db = await getDatabase();
  const now = new Date();
  const articles = await db.collection('articles').find({ publishedAt: { $gt: new Date(now.getTime() - 86400000), $lte: now } }).toArray();
  await Promise.all(articles.map(async article => {
    try {
      const response = await fetch(article.url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(15000) });
      console.log(JSON.stringify({ title: article.title, status: response.status, url: article.url, finalUrl: response.url }));
    } catch (error) {
      console.log(JSON.stringify({ title: article.title, url: article.url, error: error.cause?.code || error.message }));
    }
  }));
} finally { await closeDatabase(); }
