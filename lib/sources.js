export const defaultSources = [
  { key: 'infoq', name: 'InfoQ', type: 'rss', url: 'https://feed.infoq.com/', categories: ['Software', 'Developer Tools'] },
  { key: 'newsfile-tech', name: 'TMX Newsfile Technology', type: 'rss', url: 'https://feeds.newsfilecorp.com/industry/technology', categories: ['Software', 'SaaS'] },
  { key: 'register', name: 'The Register', type: 'rss', url: 'https://www.theregister.com/headlines.atom', categories: ['Software', 'Cloud'] },
  { key: 'aws', name: 'AWS News Blog', type: 'rss', url: 'https://aws.amazon.com/blogs/aws/feed/', categories: ['Cloud', 'Software'] },
  { key: 'google-cloud', name: 'Google Cloud Blog', type: 'rss', url: 'https://cloud.google.com/blog/rss/', categories: ['Cloud', 'Software'] },
  { key: 'github', name: 'GitHub Blog', type: 'rss', url: 'https://github.blog/feed/', categories: ['Developer Tools', 'Software'] },
  { key: 'openai', name: 'OpenAI News', type: 'rss', url: 'https://openai.com/news/rss.xml', categories: ['AI', 'Software'] },
  { key: 'techcrunch-saas', name: 'TechCrunch SaaS', type: 'rss', url: 'https://techcrunch.com/category/saas/feed/', categories: ['SaaS'] },
  { key: 'microsoft-365', name: 'Microsoft 365 Blog', type: 'rss', url: 'https://www.microsoft.com/en-us/microsoft-365/blog/feed/', categories: ['SaaS', 'Software'] }
];

export async function seedSources(db) {
  const sources = db.collection('sources');
  await sources.createIndex({ key: 1 }, { unique: true, partialFilterExpression: { key: { $type: 'string' } } });
  for (const source of defaultSources) {
    await sources.updateOne({ key: source.key }, {
      $set: { ...source, updatedAt: new Date() },
      $setOnInsert: { enabled: true, createdAt: new Date(), failureCount: 0 }
    }, { upsert: true });
  }
  return sources.find({ enabled: true }).toArray();
}
