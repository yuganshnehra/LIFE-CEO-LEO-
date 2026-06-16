/**
 * OpenAI Provider (GPT-4o, etc.)
 * Supports function calling and streaming.
 */

let OpenAI = null;
let client = null;
let _config = null;

const openaiProvider = {
  async init(config) {
    _config = config;
    if (config.apiKey) {
      try {
        const module = await import('openai');
        OpenAI = module.default || module.OpenAI;
        client = new OpenAI({ apiKey: config.apiKey });
      } catch {
        console.warn('⚠️  openai package not installed. Run: npm install openai');
      }
    }
  },

  isAvailable() {
    return client !== null;
  },

  async chat({ systemPrompt, messages, tools, temperature, maxTokens, stream, onChunk }) {
    if (!client) throw new Error('OpenAI not initialized');

    const model = _config.model || 'gpt-4o';

    // Build messages array
    const msgs = [];
    if (systemPrompt) {
      msgs.push({ role: 'system', content: systemPrompt });
    }
    msgs.push(...messages);

    // Build tools if provided
    let openaiTools;
    if (tools && tools.length > 0) {
      openaiTools = tools.map(tool => ({
        type: 'function',
        function: {
          name: tool.name,
          description: tool.description,
          parameters: tool.parameters || {},
        },
      }));
    }

    const requestParams = {
      model,
      messages: msgs,
      temperature: temperature ?? _config.temperature ?? 0.9,
      max_tokens: maxTokens ?? _config.maxOutputTokens ?? 4096,
    };

    if (openaiTools) {
      requestParams.tools = openaiTools;
    }

    // Non-streaming
    if (!stream) {
      const response = await client.chat.completions.create(requestParams);
      const choice = response.choices[0];

      const toolCalls = (choice.message.tool_calls || []).map(tc => ({
        name: tc.function.name,
        arguments: JSON.parse(tc.function.arguments || '{}'),
      }));

      return {
        text: choice.message.content || '',
        toolCalls,
        usage: {
          promptTokens: response.usage?.prompt_tokens || 0,
          completionTokens: response.usage?.completion_tokens || 0,
        },
      };
    }

    // Streaming
    requestParams.stream = true;
    const stream_ = await client.chat.completions.create(requestParams);

    let fullText = '';
    for await (const chunk of stream_) {
      const delta = chunk.choices[0]?.delta?.content || '';
      fullText += delta;
      if (onChunk && delta) {
        onChunk(delta);
      }
    }

    return {
      text: fullText,
      toolCalls: [],
      usage: {},
    };
  },
};

export default openaiProvider;
