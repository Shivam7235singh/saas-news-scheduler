import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { getDatabase, closeDatabase } from '../lib/db.js';
import { initializeDatabase } from '../lib/init-db.js';

after(async () => closeDatabase());

test('MongoDB responds and Phase 1 initialization is repeatable', async () => {
  const db = await getDatabase();
  const collections = await initializeDatabase(db);
  await initializeDatabase(db);
  const actual = new Set((await db.listCollections().toArray()).map(item => item.name));
  for (const name of collections) assert.ok(actual.has(name), `${name} exists`);
  const settings = await db.collection('settings').findOne({ _id: 'default' });
  assert.equal(settings.intervalHours, 2);
  assert.equal(settings.freshnessHours, 24);
  const indexes = await db.collection('articles').indexes();
  assert.ok(indexes.some(index => index.key.canonicalUrl === 1 && index.unique));
});
