/**
 * Ollama Provider (Local models)
 */
let _config = null;
let _available = false;

const ollamaProvider = {
  async init(config) {
    _config = config;
    if (config.baseUrl) {
      try {
        const res = await fetch(`${config.baseUrl}/api/tags`);
        if (res.ok) _available = true;
      } catch {
        console.warn('⚠️  Ollama not reachable at', config.baseUrl);
      }
    }
  },
  isAvailable() { return _available; },
  async chat({ systemPrompt, messages, temperature, maxTokens, stream, onChunk }) {
    if (!_available) throw new Error('Ollama not available');
    const model = _config.model || 'llama3.1';
    const msgs = [];
    if (systemPrompt) msgs.push({ role: 'system', content: systemPrompt });
    msgs.push(...messages);

    const body = { model, messages: msgs, stream: !!stream, options: { temperature: temperature ?? 0.9, num_predict: maxTokens ?? 4096 } };
    const res = await fetch(`${_config.baseUrl}/api/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

    if (!stream) {
      const data = await res.json();
      return { text: data.message?.content || '', toolCalls: [], usage: { promptTokens: data.prompt_eval_count || 0, completionTokens: data.eval_count || 0 } };
    }

    let fullText = '';
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const lines = decoder.decode(value).split('\n').filter(Boolean);
      for (const line of lines) {
        try {
          const data = JSON.parse(line);
          const chunk = data.message?.content || '';
          fullText += chunk;
          if (onChunk && chunk) onChunk(chunk);
        } catch {}
      }
    }
    return { text: fullText, toolCalls: [], usage: {} };
  },
};
export default ollamaProvider;
