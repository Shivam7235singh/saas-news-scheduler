import { getDatabase, closeDatabase } from '../lib/db.js';
import { initializeDatabase } from '../lib/init-db.js';

try {
  const db = await getDatabase();
  const collections = await initializeDatabase(db);
  console.log(`Initialized ${db.databaseName}: ${collections.join(', ')}`);
} catch (error) {
  console.error('Database initialization failed:', error.message);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}
