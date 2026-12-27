import { getDatabase, closeDatabase } from '../lib/db.js';
import { initializeDatabase } from '../lib/init-db.js';
import { collectNews } from '../lib/collect-news.js';

try {
  const db = await getDatabase();
  await initializeDatabase(db);
  const result = await collectNews(db);
  console.log(JSON.stringify(result, null, 2));
  if (result.status === 'failed') process.exitCode = 1;
} catch (error) {
  console.error('Collection failed:', error.message);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}
