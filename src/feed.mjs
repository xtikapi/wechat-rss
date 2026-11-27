/**
 * Pure RSS 2.0 / Atom / Markdown / JSON formatters for WeChat Official Account posts
 * returned by XTikAPI (`POST /v1/wechat_mp/posts/list` & `POST /v1/wechat_mp/posts/detail`).
 */

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toRfc822(iso) {
  const d = iso ? new Date(iso) : new Date();
  return Number.isNaN(d.getTime()) ? new Date().toUTCString() : d.toUTCString();
}

export function renderRss({ title, link, description, items }) {
  const itemXml = items
    .map((item) => {
      const itemTitle = item.title || (item.text || '').split('\n')[0].slice(0, 120) || item.id;
      const body = item.fullText || item.text || '';
      const cover = item.cover ? `<p><img src="${escapeXml(item.cover)}" alt="" /></p>` : '';
      return `    <item>
      <title>${escapeXml(itemTitle)}</title>
      <link>${escapeXml(item.url || link)}</link>
      <guid isPermaLink="false">${escapeXml(item.id || item.url)}</guid>
      <pubDate>${escapeXml(toRfc822(item.createdAt))}</pubDate>
      <description><![CDATA[${cover}${body}]]></description>
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(title)}</title>
    <link>${escapeXml(link)}</link>
    <description>${escapeXml(description)}</description>
    <generator>xtikapi/wechat-rss (https://xtikapi.com)</generator>
${itemXml}
  </channel>
</rss>
`;
}

export function renderMarkdown({ title, items }) {
  const lines = [`# ${title}`, ''];
  for (const item of items) {
    const itemTitle = item.title || (item.text || '').split('\n')[0].slice(0, 120) || item.id;
    lines.push(`## ${itemTitle}`);
    if (item.createdAt) lines.push(`- Date: ${item.createdAt}`);
    if (item.url) lines.push(`- URL: ${item.url}`);
    lines.push('');
    lines.push(item.fullText || item.text || '');
    lines.push('', '---', '');
  }
  return lines.join('\n');
}

export async function fetchWechatPosts({
  accountId,
  apiKey,
  baseUrl = 'https://xtikapi.com',
  limit = 10,
  fullText = false,
  fetchImpl = globalThis.fetch,
}) {
  if (!apiKey) {
    throw new Error('XTIKAPI_API_KEY is required. Get a key at https://xtikapi.com/settings/apikeys');
  }
  const headers = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  const listResp = await fetchImpl(`${baseUrl.replace(/\/$/, '')}/v1/wechat_mp/posts/list`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ id: accountId, limit }),
  });
  const listJson = await listResp.json();
  if (!listResp.ok) {
    throw new Error(listJson?.error?.message || `XTikAPI error HTTP ${listResp.status}`);
  }

  const items = Array.isArray(listJson?.data?.items) ? listJson.data.items : [];
  if (fullText) {
    for (const item of items) {
      if (!item.url) continue;
      const detailResp = await fetchImpl(`${baseUrl.replace(/\/$/, '')}/v1/wechat_mp/posts/detail`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ url: item.url }),
      });
      if (detailResp.ok) {
        const detailJson = await detailResp.json();
        if (detailJson?.data?.text) item.fullText = detailJson.data.text;
        if (detailJson?.data?.author?.name && !item.author) item.author = detailJson.data.author;
      }
    }
  }
  return { items, meta: listJson.meta };
}
