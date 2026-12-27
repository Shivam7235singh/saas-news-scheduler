import Parser from 'rss-parser';
import { defaultSources } from '../lib/sources.js';
import { normalizeArticle } from '../lib/collect-news.js';

const parser = new Parser({ customFields: { item: [['published', 'publishedRaw'], ['dc:date', 'dcDate']] } });
const now = new Date();
console.log('Current UTC:', now.toISOString());
const candidates = process.argv.includes('--configured') ? defaultSources : [
  { key: 'newsfile-tech', url: 'https://feeds.newsfilecorp.com/industry/technology' },
  { key: 'ars', url: 'https://feeds.arstechnica.com/arstechnica/index' },
  { key: 'verge', url: 'https://www.theverge.com/rss/index.xml' },
  { key: 'wired', url: 'https://www.wired.com/feed/category/business/latest/rss' },
  { key: 'infoq', url: 'https://feed.infoq.com/' },
  { key: 'venturebeat', url: 'https://venturebeat.com/feed/' },
  { key: 'techcrunch-tag', url: 'https://techcrunch.com/tag/saas/feed/' },
  { key: 'register', url: 'https://www.theregister.com/headlines.atom' }
];
await Promise.all(candidates.map(async source => {
  try {
    const response = await fetch(source.url, { signal: AbortSignal.timeout(25000) });
    if (!response.ok) { console.log(source.key, 'HTTP', response.status); return; }
    const feed = await parser.parseString(await response.text());
    const items = feed.items || [];
    console.log(source.key, JSON.stringify({ count: items.length, matched: items.filter(item => normalizeArticle(item, source, now)).length,
      latest: items.slice(0, 2).map(item => ({ title: item.title, pubDate: item.pubDate, isoDate: item.isoDate, publishedRaw: item.publishedRaw, dcDate: item.dcDate, link: item.link })) }));
  } catch (error) { console.log(source.key, 'failed:', error.cause?.code || error.message); }
}));
