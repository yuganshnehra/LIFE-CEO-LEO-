/**
 * Web Search Tool
 */
import { registerTool } from './registry.js';

export function registerWebSearchTool() {
  registerTool('web_search', {
    description: 'Search the web for current information. Returns search results with titles, snippets, and URLs.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search query' },
        count: { type: 'number', description: 'Number of results (default 5)' },
      },
      required: ['query'],
    },
  }, async (args) => {
    const { query, count = 5 } = args;
    // Use DuckDuckGo instant answer API (no key required)
    try {
      const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      const data = await res.json();

      const results = [];
      if (data.AbstractText) {
        results.push({ title: data.Heading || query, snippet: data.AbstractText, url: data.AbstractURL || '' });
      }
      for (const topic of (data.RelatedTopics || []).slice(0, count)) {
        if (topic.Text) {
          results.push({ title: topic.Text.slice(0, 80), snippet: topic.Text, url: topic.FirstURL || '' });
        }
      }

      if (results.length === 0) {
        return { results: [], note: 'No instant results. Try a more specific query or use web_fetch on a search engine URL.' };
      }
      return { results };
    } catch (err) {
      return { error: err.message };
    }
  });
}
