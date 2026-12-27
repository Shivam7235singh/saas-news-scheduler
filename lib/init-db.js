export async function initializeDatabase(db) {
  await db.command({ ping: 1 });
  const collections = ['articles', 'sources', 'runs', 'deliveries', 'settings', 'articleDeliveries'];
  for (const name of collections) {
    try {
      await db.createCollection(name);
    } catch (error) {
      if (error.code !== 48) throw error;
    }
  }
  await db.collection('articles').createIndex({ canonicalUrl: 1 }, { unique: true });
  await db.collection('articles').createIndex({ publishedAt: -1 });
  await db.collection('articles').createIndex({ categories: 1, publishedAt: -1 });
  await db.collection('runs').createIndex({ scheduleKey: 1 }, { unique: true });
  await db.collection('runs').createIndex({ status: 1, leaseUntil: 1 });
  await db.collection('deliveries').createIndex({ runId: 1, destinationId: 1 }, { unique: true });
  await db.collection('articleDeliveries').createIndex({ articleId: 1, destinationId: 1 }, { unique: true });
  await db.collection('settings').updateOne({ _id: 'default' }, {
    $setOnInsert: {
      intervalHours: 2, timezone: 'UTC', freshnessHours: 24, maxArticles: 10,
      language: 'en', categories: ['SaaS', 'Software', 'AI', 'Cloud'],
      deliveryChannel: 'telegram', enabled: false, createdAt: new Date()
    }
  }, { upsert: true });
  return collections;
}
