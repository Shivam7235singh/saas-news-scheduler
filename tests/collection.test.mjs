import test from 'node:test';
import assert from 'node:assert/strict';
import { canonicalizeUrl, isRecent, normalizeArticle, classify } from '../lib/collect-news.js';

const now = new Date('2026-12-27T06:00:00Z');
const source = { key: 'example', name: 'Example' };

test('publication window excludes old, future and missing timestamps', () => {
  assert.equal(isRecent('2026-12-26T06:00:00Z', now), false);
  assert.equal(isRecent('2026-12-26T06:00:01Z', now), true);
  assert.equal(isRecent('2026-12-27T06:00:01Z', now), false);
  assert.equal(isRecent(undefined, now), false);
});

test('canonical URLs remove tracking parameters and fragments', () => {
  assert.equal(canonicalizeUrl('https://example.com/news?utm_source=x&id=3#part'), 'https://example.com/news?id=3');
  assert.equal(canonicalizeUrl('not a URL'), null);
});

test('normalization requires a publication date and relevant topic', () => {
  const item = { title: 'New SaaS software', link: 'https://example.com/news', pubDate: '2026-12-27T05:00:00Z' };
  assert.equal(normalizeArticle(item, source, now).publisher, 'Example');
  assert.equal(normalizeArticle({ ...item, pubDate: undefined, updatedRaw: item.pubDate }, source, now), null);
  assert.equal(normalizeArticle({ ...item, title: 'Football results' }, source, now), null);
  assert.ok(classify('Cloud developer tools').includes('Cloud'));
});
