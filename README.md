# SaaS & Software News Monitor

Phase 1 provides the Next.js workspace and MongoDB connection. Phase 2 adds manual news collection from RSS feeds, a recent articles API and dashboard. Automatic scheduling and Telegram delivery remain future work.

## Local setup

Requires Node.js 24 and a MongoDB connection. Copy `.env.example` to `.env.local` and set `MONGODB_URI` and `MONGODB_DB` for your database. For the portable MongoDB installation included on this laptop, run `npm run mongo` from the project directory in a separate terminal. It uses port 27027 and stores data in `.local/data`.

```powershell
npm install
npm run db:init
npm test
npm run dev
```

Open http://localhost:3000. The health endpoint is at http://localhost:3000/api/health.

Press Ctrl+C in the MongoDB terminal to stop it. The portable binary and data live in `.local` and are excluded from Git. For another machine, install MongoDB Community separately or use an Atlas connection string.

The database test initializes the configured database and checks collections, settings and indexes. Initialization is repeatable and preserves existing settings.

## Collect and view news

With MongoDB running in a separate terminal, use the following commands from the project folder.

```powershell
npm run collect
npm run news
```

Collection reads the configured feeds in `lib/sources.js`, filters articles to the previous 24 hours, removes URL tracking parameters and upserts articles by canonical URL. It records source results in `runs`. A partial result means one or more sources failed while others completed. The dashboard and `/api/articles` show recent articles.

To add GNews search, set `GNEWS_API_KEY` in `.env.local`. RSS works without a key. Feed availability and publication frequency vary. The collector rejects entries without a publication date and skips entries that only provide an update date.

Run `npm test` for the date, URL, classification and MongoDB checks. Run `npm run build` for the production build. The optional `node --env-file-if-exists=.env.local scripts/check-article-links.mjs` command checks recent article URLs with HTTP HEAD requests. Some publishers return a response that does not confirm page availability.
