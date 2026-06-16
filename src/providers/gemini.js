/**
 * Google Gemini AI Provider
 * Ported from the existing ai/gemini.js but adapted to the new provider interface.
 */

import { GoogleGenAI } from '@google/genai';

let ai = null;
let _config = null;

const geminiProvider = {
  async init(config) {
    _config = config;
    if (config.apiKey) {
      ai = new GoogleGenAI({ apiKey: config.apiKey });
    }
  },

  isAvailable() {
    return ai !== null;
  },

  async chat({ systemPrompt, messages, tools, temperature, maxTokens, stream, onChunk }) {
    if (!ai) throw new Error('Gemini not initialized');

    const model = _config.model || 'gemini-2.0-flash';

    // Convert messages to Gemini format
    const contents = messages.map(msg => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    }));

    // Build tool declarations if provided
    let toolDeclarations;
    if (tools && tools.length > 0) {
      toolDeclarations = [{
        functionDeclarations: tools.map(tool => ({
          name: tool.name,
          description: tool.description,
          parameters: tool.parameters || {},
        })),
      }];
    }

    const requestConfig = {
      systemInstruction: systemPrompt,
      temperature: temperature ?? _config.temperature ?? 0.9,
      maxOutputTokens: maxTokens ?? _config.maxOutputTokens ?? 4096,
    };

    if (toolDeclarations) {
      requestConfig.tools = toolDeclarations;
    }

    // Non-streaming
    if (!stream) {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: requestConfig,
      });

      const text = response.text?.trim() || '';
      const toolCalls = extractToolCalls(response);

      return {
        text,
        toolCalls,
        usage: {
          promptTokens: response.usageMetadata?.promptTokenCount || 0,
          completionTokens: response.usageMetadata?.candidatesTokenCount || 0,
        },
      };
    }

    // Streaming
    const response = await ai.models.generateContentStream({
      model,
      contents,
      config: requestConfig,
    });

    let fullText = '';
    for await (const chunk of response) {
      const chunkText = chunk.text || '';
      fullText += chunkText;
      if (onChunk) {
        onChunk(chunkText);
      }
    }

    return {
      text: fullText.trim(),
      toolCalls: [],
      usage: {},
    };
  },
};

function extractToolCalls(response) {
  const calls = [];
  const candidates = response.candidates || [];
  for (const candidate of candidates) {
    const parts = candidate.content?.parts || [];
    for (const part of parts) {
      if (part.functionCall) {
        calls.push({
          name: part.functionCall.name,
          arguments: part.functionCall.args || {},
        });
      }
    }
  }
  return calls;
}

export default geminiProvider;
