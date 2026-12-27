import { getDatabase } from '../../../lib/db.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const db = await getDatabase();
    await db.command({ ping: 1 });
    return Response.json({ status: 'ok', database: 'connected' });
  } catch {
    return Response.json({ status: 'unavailable', database: 'disconnected' }, { status: 503 });
  }
}
