/**
 * Anthropic Provider (Claude)
 */
let client = null;
let _config = null;

const anthropicProvider = {
  async init(config) {
    _config = config;
    if (config.apiKey) {
      try {
        const mod = await import('@anthropic-ai/sdk');
        const Anthropic = mod.default || mod.Anthropic;
        client = new Anthropic({ apiKey: config.apiKey });
      } catch {
        console.warn('⚠️  @anthropic-ai/sdk not installed. Run: npm install @anthropic-ai/sdk');
      }
    }
  },
  isAvailable() { return client !== null; },
  async chat({ systemPrompt, messages, tools, temperature, maxTokens, stream, onChunk }) {
    if (!client) throw new Error('Anthropic not initialized');
    const model = _config.model || 'claude-sonnet-4-20250514';
    const params = {
      model,
      system: systemPrompt || '',
      messages: messages.map(m => ({ role: m.role === 'system' ? 'user' : m.role, content: m.content })),
      max_tokens: maxTokens ?? _config.maxOutputTokens ?? 4096,
      temperature: temperature ?? _config.temperature ?? 0.9,
    };
    if (tools?.length) {
      params.tools = tools.map(t => ({ name: t.name, description: t.description, input_schema: t.parameters || { type: 'object', properties: {} } }));
    }
    if (!stream) {
      const res = await client.messages.create(params);
      let text = '';
      const toolCalls = [];
      for (const b of res.content) {
        if (b.type === 'text') text += b.text;
        else if (b.type === 'tool_use') toolCalls.push({ name: b.name, arguments: b.input || {} });
      }
      return { text, toolCalls, usage: { promptTokens: res.usage?.input_tokens || 0, completionTokens: res.usage?.output_tokens || 0 } };
    }
    const s = client.messages.stream(params);
    let fullText = '';
    s.on('text', (t) => { fullText += t; if (onChunk) onChunk(t); });
    await s.finalMessage();
    return { text: fullText, toolCalls: [], usage: {} };
  },
};
export default anthropicProvider;
