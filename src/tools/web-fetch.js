/**
 * Web Fetch Tool — Fetch and parse URLs
 */
import { registerTool } from './registry.js';

export function registerWebFetchTool() {
  registerTool('web_fetch', {
    description: 'Fetch content from a URL and return it as text. Useful for reading web pages, APIs, documentation.',
    parameters: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'The URL to fetch' },
        method: { type: 'string', description: 'HTTP method (default GET)' },
        headers: { type: 'object', description: 'Additional headers' },
      },
      required: ['url'],
    },
  }, async (args) => {
    const { url, method = 'GET', headers = {} } = args;
    try {
      const res = await fetch(url, {
        method,
        headers: { 'User-Agent': 'LifeCEO/1.0', ...headers },
        signal: AbortSignal.timeout(15000),
      });
      const contentType = res.headers.get('content-type') || '';
      let body;
      if (contentType.includes('json')) {
        body = JSON.stringify(await res.json(), null, 2);
      } else {
        body = await res.text();
      }
      // Truncate large responses
      if (body.length > 10000) body = body.slice(0, 10000) + '\n... [truncated]';
      return { status: res.status, contentType, body };
    } catch (err) {
      return { error: err.message };
    }
  });
}
