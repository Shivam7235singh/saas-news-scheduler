import { getDatabase } from '../../../lib/db.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const limit = Math.max(1, Math.min(100, Number.parseInt(params.get('limit'), 10) || 20));
  try {
    const db = await getDatabase();
    const now = new Date();
    const articles = await db.collection('articles').find({ publishedAt: { $gt: new Date(now.getTime() - 86400000), $lte: now } })
      .sort({ publishedAt: -1 }).limit(limit).toArray();
    return Response.json({ articles, count: articles.length });
  } catch {
    return Response.json({ error: 'Unable to read articles' }, { status: 503 });
  }
}
