import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchWechatPosts, renderMarkdown, renderRss } from '../src/feed.mjs';

test('renderRss escapes XML and emits valid RSS 2.0 channel', () => {
  const xml = renderRss({
    title: 'Tech & AI',
    link: 'https://xtikapi.com/apis/wechat_mp',
    description: 'Feed',
    items: [
      {
        id: '100_1',
        url: 'https://mp.weixin.qq.com/s/abc?a=1&b=2',
        text: 'Hello <World>',
        createdAt: '2026-11-19T01:19:42.000Z',
        cover: 'https://example.com/cover.jpg',
      },
    ],
  });
  assert.match(xml, /<title>Tech &amp; AI<\/title>/);
  assert.match(xml, /<guid isPermaLink="false">100_1<\/guid>/);
  assert.match(xml, /https:\/\/mp\.weixin\.qq\.com\/s\/abc\?a=1&amp;b=2/);
});

test('fetchWechatPosts calls POST /v1/wechat_mp/posts/list and optional detail', async () => {
  const calls = [];
  const res = await fetchWechatPosts({
    accountId: 'gh_test',
    apiKey: 'dk_test',
    fullText: true,
    fetchImpl: async (url, init) => {
      calls.push(String(url));
      if (String(url).endsWith('/posts/list')) {
        return new Response(
          JSON.stringify({
            data: { items: [{ id: '1', url: 'https://mp.weixin.qq.com/s/1', text: 'Title', createdAt: '2026-11-19T00:00:00Z' }] },
            meta: { request_id: 'r1' },
          }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify({ data: { text: 'Full article body' }, meta: { request_id: 'r2' } }),
        { status: 200 }
      );
    },
  });
  assert.equal(calls.length, 2);
  assert.equal(res.items[0].fullText, 'Full article body');
  assert.match(renderMarkdown({ title: 'Demo', items: res.items }), /Full article body/);
});
