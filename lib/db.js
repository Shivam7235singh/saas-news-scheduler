import { MongoClient } from 'mongodb';

const globalCache = globalThis;

export async function getDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is required');
  if (!globalCache.newsMongoPromise) {
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
    globalCache.newsMongoPromise = client.connect().catch(async (error) => {
      globalCache.newsMongoPromise = undefined;
      await client.close();
      throw error;
    });
  }
  const client = await globalCache.newsMongoPromise;
  return client.db(process.env.MONGODB_DB || 'saas_news_scheduler');
}

export async function closeDatabase() {
  const connection = globalCache.newsMongoPromise;
  globalCache.newsMongoPromise = undefined;
  if (connection) await (await connection).close();
}
