# wechat-rss — WeChat Official Account (微信公众号) to RSS / Markdown / JSON

Turn any **WeChat Official Account (微信公众号)** into a clean **RSS 2.0**, **Markdown**, or **JSON** feed — with **zero WeChat login, zero WeRead cookies, zero headless browser, and zero account ban risk**.

A drop-in hosted-API alternative when self-hosted cookie scrapers (`wewe-rss`, `we-mp-rss`, `wechat-article-exporter`) hit token expiry, 401/403 rate limits, or WeChat Reading session bans.

Powered by [XTikAPI](https://xtikapi.com/apis/wechat_mp) (`$0.02` per call, errors never charged, free trial credit with no card required).

## Features

- **Zero dependencies** (Node.js 18+ only)
- **RSS 2.0, Markdown, and JSON** outputs (great for Follow, FreshRSS, Miniflux, Obsidian, Notion, and AI agents)
- **Built-in HTTP server with in-memory TTL caching** (`--cache-minutes 30`) to keep API costs tiny
- **Optional full-article text** (`--full-text` / `?full=1`) via `POST /v1/wechat_mp/posts/detail`

## Quick Start

1. Get an API key (includes free trial credit) at [https://xtikapi.com/settings/apikeys](https://xtikapi.com/settings/apikeys).
2. Fetch a WeChat Official Account's latest articles as RSS or Markdown:

```bash
export XTIKAPI_API_KEY="dk_your_api_key"

# Print RSS 2.0 XML
node bin/wechat-rss.mjs fetch <wechat_account_id> --limit 10 --format rss

# Export Markdown with full article text
node bin/wechat-rss.mjs fetch <wechat_account_id> --limit 5 --format md --full-text
```

3. Or run a self-hosted RSS server for your RSS reader:

```bash
XTIKAPI_API_KEY=dk_your_api_key node bin/wechat-rss.mjs serve --port 8787 --cache-minutes 60
```

Then subscribe in any RSS reader:
- RSS 2.0: `http://localhost:8787/rss/<wechat_account_id>.xml`
- Markdown: `http://localhost:8787/md/<wechat_account_id>.md?full=1`
- JSON: `http://localhost:8787/json/<wechat_account_id>.json`

## Cost Transparency

- `POST /v1/wechat_mp/posts/list`: **$0.02** per call (returns a page of recent articles)
- `POST /v1/wechat_mp/posts/detail` (optional `--full-text`): **$0.02** per article
- With `--cache-minutes 60` (24 refreshes/day), monitoring one account costs **~$0.48/day** with zero maintenance or cookie renewals.

## Also Need Douyin, Xiaohongshu, WeChat Channels, TikTok, or X?

See [github.com/xtikapi](https://github.com/xtikapi) for our TypeScript SDK, Python SDK, MCP Server (`https://xtikapi.com/v1/mcp`), n8n Node, and Dify Plugin covering **19 platforms / 229 endpoints**.

## License

MIT © [XTikAPI](https://xtikapi.com)
