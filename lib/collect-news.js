import Parser from 'rss-parser';
import { randomUUID } from 'node:crypto';
import { seedSources } from './sources.js';

const parser = new Parser({ customFields: { item: [['published', 'publishedRaw'], ['updated', 'updatedRaw'], ['dc:date', 'dcDate']] } });
const HOUR = 60 * 60 * 1000;

export function canonicalizeUrl(value) {
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
    url.hash = '';
    for (const key of [...url.searchParams.keys()]) {
      if (/^utm_/i.test(key) || ['fbclid', 'gclid', 'mc_cid', 'mc_eid'].includes(key.toLowerCase())) url.searchParams.delete(key);
    }
    url.searchParams.sort();
    return url.toString();
  } catch { return null; }
}

export function isRecent(value, now = new Date()) {
  if (!value) return false;
  const time = new Date(value).getTime();
  return Number.isFinite(time) && time > now.getTime() - 24 * HOUR && time <= now.getTime();
}

function plainText(value = '') {
  return String(value).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/\s+/g, ' ').trim();
}

export function classify(title, description = '') {
  const text = `${title} ${description}`.toLowerCase();
  const rules = [
    ['SaaS', /\bsaas\b|software.as.a.service|subscription software/],
    ['AI', /\bai\b|artificial intelligence|language model|llm\b|agentic/],
    ['Cloud', /\bcloud\b|\baws\b|\bazure\b|kubernetes|serverless/],
    ['Developer Tools', /developer tool|\bapi\b|\bsdk\b|open.source|github|framework|\bdeveloper\b/],
    ['Funding', /funding round|series [a-f]\b|venture capital|raises? \$|seed funding/],
    ['Acquisition', /acqui(sition|re|res|red)|merger|to buy\b/],
    ['Software', /\bsoftware\b|\bcrm\b|\berp\b|enterprise applications?|productivity app/]
  ];
  return rules.filter(([, pattern]) => pattern.test(text)).map(([category]) => category);
}

export function normalizeArticle(item, source, now = new Date()) {
  const title = plainText(item.title);
  const url = canonicalizeUrl(item.link || item.url);
  // Require a publication date. An updated date alone can make old news look new.
  const rawDate = item.publishedRaw || item.dcDate || item.publishedAt || (!item.updatedRaw && item.pubDate);
  if (!title || !url || !isRecent(rawDate, now)) return null;
  const excerpt = plainText(item.contentSnippet || item.description || item.content || '').slice(0, 1000);
  const categories = classify(title, excerpt);
  if (!categories.some(category => ['SaaS', 'Software', 'AI', 'Cloud', 'Developer Tools'].includes(category))) return null;
  return { title, url, canonicalUrl: url, publisher: item.source?.name || source.name,
    publishedAt: new Date(rawDate), excerpt, categories, sourceKey: source.key, discoveredAt: now };
}

async function fetchFeed(source) {
  const response = await fetch(source.url, { signal: AbortSignal.timeout(25000), headers: { 'User-Agent': 'SaaSNewsMonitor/0.1', Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*' } });
  if (!response.ok) throw new Error(`Feed returned HTTP ${response.status}`);
  const xml = await response.text();
  let feed;
  try {
    feed = await parser.parseString(xml);
  } catch (error) {
    if (!/entity name/i.test(error.message)) throw error;
    const repaired = xml.replace(/&(?!#\d+;|#x[\da-f]+;|[a-z][\da-z]*;)/gi, '&amp;');
    feed = await parser.parseString(repaired);
  }
  return feed.items || [];
}

async function fetchGNews(now) {
  const url = new URL('https://gnews.io/api/v4/search');
  url.search = new URLSearchParams({ q: '(SaaS OR "software company" OR "enterprise software")', lang: 'en',
    from: new Date(now.getTime() - 24 * HOUR).toISOString(), to: now.toISOString(), sortby: 'publishedAt', apikey: process.env.GNEWS_API_KEY });
  const response = await fetch(url, { signal: AbortSignal.timeout(25000) });
  if (!response.ok) throw new Error(`GNews returned HTTP ${response.status}`);
  const data = await response.json();
  return data.articles || [];
}

export async function collectNews(db) {
  const now = new Date();
  const sources = await seedSources(db);
  if (process.env.GNEWS_API_KEY && !sources.some(source => source.key === 'gnews')) {
    sources.push({ key: 'gnews', name: 'GNews', type: 'gnews' });
  }
  const scheduleKey = `manual:${randomUUID()}`;
  const run = await db.collection('runs').insertOne({ scheduleKey, scheduledFor: now, startedAt: now,
    windowStart: new Date(now.getTime() - 24 * HOUR), windowEnd: now, status: 'running' });
  const results = [];
  // Process sources concurrently. A single unavailable publisher does not stop the run.
  await Promise.all(sources.map(async source => {
    try {
      const items = source.type === 'gnews' ? await fetchGNews(now) : await fetchFeed(source);
      const articles = items.map(item => normalizeArticle(item, source, now)).filter(Boolean);
      let inserted = 0;
      for (const article of articles) {
        const result = await db.collection('articles').updateOne({ canonicalUrl: article.canonicalUrl }, {
          $setOnInsert: { ...article, createdAt: now },
          $set: { lastSeenAt: now }
        }, { upsert: true });
        inserted += result.upsertedCount;
      }
      if (source._id) await db.collection('sources').updateOne({ _id: source._id }, { $set: { lastFetchedAt: now, failureCount: 0, lastError: null } });
      results.push({ source: source.key, fetched: items.length, matched: articles.length, inserted, status: 'ok' });
    } catch (error) {
      // Keep provider URLs and credentials out of persisted error messages.
      const message = /^Feed returned HTTP|^GNews returned HTTP/.test(error.message) ? error.message : 'Source fetch or processing failed';
      if (source._id) await db.collection('sources').updateOne({ _id: source._id }, { $set: { lastFetchedAt: now, lastError: message }, $inc: { failureCount: 1 } });
      results.push({ source: source.key, status: 'failed', error: message });
    }
  }));
  const status = results.every(result => result.status === 'failed') ? 'failed' : results.some(result => result.status === 'failed') ? 'partial' : 'completed';
  const insertedCount = results.reduce((sum, result) => sum + (result.inserted || 0), 0);
  const matchedCount = results.reduce((sum, result) => sum + (result.matched || 0), 0);
  await db.collection('runs').updateOne({ _id: run.insertedId }, { $set: { status, finishedAt: new Date(), insertedCount, matchedCount, sources: results } });
  return { runId: run.insertedId.toString(), status, insertedCount, matchedCount, sources: results };
}
