import { getDatabase, closeDatabase } from '../lib/db.js';

try {
  const db = await getDatabase();
  const now = new Date();
  const articles = await db.collection('articles').find({ publishedAt: { $gt: new Date(now.getTime() - 86400000), $lte: now } })
    .sort({ publishedAt: -1 }).limit(100).toArray();
  console.log(JSON.stringify(articles.map(({ title, url, publisher, publishedAt, categories }) => ({ title, url, publisher, publishedAt, categories })), null, 2));
} finally {
  await closeDatabase();
}
