#!/usr/bin/env node
import http from 'node:http';
import { fetchWechatPosts, renderMarkdown, renderRss } from '../src/feed.mjs';

const args = process.argv.slice(2);
if (args.length === 0 || args.includes('-h') || args.includes('--help')) {
  console.log(`wechat-rss — WeChat Official Account (微信公众号) to RSS / Markdown / JSON (zero cookies)

Usage:
  XTIKAPI_API_KEY=dk_... wechat-rss fetch <account_id> [--limit 10] [--format rss|md|json] [--full-text]
  XTIKAPI_API_KEY=dk_... wechat-rss serve [--port 8787] [--cache-minutes 30]

Server routes:
  GET /rss/<account_id>.xml   (RSS 2.0 feed, optional ?limit=10&full=1)
  GET /json/<account_id>.json (Normalized JSON feed)
  GET /md/<account_id>.md     (Markdown digest for LLMs / Obsidian / Notion)

Get a free trial API key (no card required): https://xtikapi.com/settings/apikeys`);
  process.exit(0);
}

const cmd = args[0];
const apiKey = process.env.XTIKAPI_API_KEY || '';
const getFlag = (name, fallback) => {
  const idx = args.indexOf(name);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
};

if (cmd === 'fetch') {
  const accountId = args[1];
  if (!accountId) {
    console.error('Usage: wechat-rss fetch <account_id> [--limit 10] [--format rss|md|json] [--full-text]');
    process.exit(1);
  }
  const limit = Number(getFlag('--limit', '10'));
  const format = getFlag('--format', 'rss');
  const fullText = args.includes('--full-text');
  const { items } = await fetchWechatPosts({ accountId, apiKey, limit, fullText });
  if (format === 'json') {
    console.log(JSON.stringify({ accountId, items }, null, 2));
  } else if (format === 'md' || format === 'markdown') {
    console.log(renderMarkdown({ title: `WeChat MP: ${accountId}`, items }));
  } else {
    console.log(
      renderRss({
        title: `WeChat Official Account (${accountId})`,
        link: `https://xtikapi.com/apis/wechat_mp`,
        description: `RSS feed for WeChat Official Account ${accountId} generated via XTikAPI`,
        items,
      })
    );
  }
} else if (cmd === 'serve') {
  const port = Number(getFlag('--port', process.env.PORT || '8787'));
  const cacheMs = Number(getFlag('--cache-minutes', '30')) * 60_000;
  const cache = new Map();

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://localhost:${port}`);
    const match = /^\/(rss|json|md)\/([^/]+?)(?:\.(xml|json|md))?$/.exec(url.pathname);
    if (!match) {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('wechat-rss server running. Try /rss/<account_id>.xml, /json/<account_id>.json, or /md/<account_id>.md\n');
      return;
    }
    const [, kind, rawId] = match;
    const accountId = decodeURIComponent(rawId);
    const limit = Math.min(20, Math.max(1, Number(url.searchParams.get('limit') || '10')));
    const fullText = url.searchParams.get('full') === '1';
    const key = `${accountId}:${limit}:${fullText}`;

    try {
      let entry = cache.get(key);
      if (!entry || Date.now() - entry.at > cacheMs) {
        const data = await fetchWechatPosts({ accountId, apiKey, limit, fullText });
        entry = { at: Date.now(), items: data.items };
        cache.set(key, entry);
      }
      if (kind === 'json') {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ accountId, items: entry.items }, null, 2));
      } else if (kind === 'md') {
        res.writeHead(200, { 'Content-Type': 'text/markdown; charset=utf-8' });
        res.end(renderMarkdown({ title: `WeChat MP: ${accountId}`, items: entry.items }));
      } else {
        res.writeHead(200, { 'Content-Type': 'application/rss+xml; charset=utf-8' });
        res.end(
          renderRss({
            title: `WeChat Official Account (${accountId})`,
            link: 'https://xtikapi.com/apis/wechat_mp',
            description: `RSS feed for WeChat Official Account ${accountId}`,
            items: entry.items,
          })
        );
      }
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }));
    }
  });

  server.listen(port, () => {
    console.log(`wechat-rss listening on http://localhost:${port}`);
  });
} else {
  console.error(`Unknown command: ${cmd}`);
  process.exit(1);
}
