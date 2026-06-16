/**
 * AI Provider Registry
 * Manages multiple AI model providers with automatic failover.
 * Inspired by OpenClaw's multi-provider architecture.
 */

import { getConfig } from '../config/index.js';

const providers = new Map();

/**
 * Register a provider
 * @param {string} name
 * @param {object} provider - { init, chat, isAvailable }
 */
export function registerProvider(name, provider) {
  providers.set(name, provider);
}

/**
 * Get the default provider name from config
 */
export function getDefaultProviderName() {
  return getConfig().providers.default || 'gemini';
}

/**
 * Get a specific provider, or the default
 */
export function getProvider(name) {
  const providerName = name || getDefaultProviderName();
  const provider = providers.get(providerName);
  if (!provider) {
    throw new Error(`Unknown provider: ${providerName}. Available: ${Array.from(providers.keys()).join(', ')}`);
  }
  return { name: providerName, provider };
}

/**
 * Initialize all configured providers
 */
export async function initProviders() {
  const config = getConfig();

  for (const [name, provider] of providers) {
    const providerConfig = config.providers[name];
    if (providerConfig) {
      try {
        await provider.init(providerConfig);
        if (provider.isAvailable()) {
          console.log(`✅ Provider "${name}" initialized (model: ${providerConfig.model || 'default'})`);
        }
      } catch (err) {
        console.warn(`⚠️  Provider "${name}" failed to initialize:`, err.message);
      }
    }
  }

  // Check at least one provider is available
  const available = getAvailableProviders();
  if (available.length === 0) {
    console.error('❌ No AI providers available. Configure at least one API key.');
  } else {
    console.log(`🤖 ${available.length} provider(s) available: ${available.join(', ')}`);
  }
}

/**
 * Get list of available (initialized) provider names
 */
export function getAvailableProviders() {
  return Array.from(providers.entries())
    .filter(([, p]) => p.isAvailable())
    .map(([name]) => name);
}

/**
 * Send a chat completion request with automatic failover
 *
 * @param {object} options
 * @param {string} options.systemPrompt
 * @param {Array} options.messages - [{ role: 'user'|'assistant'|'system', content: string }]
 * @param {Array} [options.tools] - Tool definitions for function calling
 * @param {string} [options.provider] - Specific provider name
 * @param {number} [options.temperature]
 * @param {number} [options.maxTokens]
 * @param {boolean} [options.stream] - Whether to stream the response
 * @param {function} [options.onChunk] - Callback for streaming chunks
 *
 * @returns {Promise<{ text: string, toolCalls?: Array, usage?: object, provider: string }>}
 */
export async function chat(options) {
  const {
    systemPrompt,
    messages,
    tools,
    provider: preferredProvider,
    temperature,
    maxTokens,
    stream = false,
    onChunk,
  } = options;

  // Build provider order: preferred → default → all available
  const providerOrder = buildFailoverOrder(preferredProvider);

  let lastError = null;

  for (const providerName of providerOrder) {
    const provider = providers.get(providerName);
    if (!provider || !provider.isAvailable()) continue;

    try {
      const result = await provider.chat({
        systemPrompt,
        messages,
        tools,
        temperature,
        maxTokens,
        stream,
        onChunk,
      });

      return {
        ...result,
        provider: providerName,
      };
    } catch (err) {
      lastError = err;
      console.warn(`⚠️  Provider "${providerName}" failed:`, err.message);
      // Try next provider
    }
  }

  throw new Error(
    `All providers failed. Last error: ${lastError?.message || 'No providers available'}`
  );
}

/**
 * Build the failover order for providers
 */
function buildFailoverOrder(preferred) {
  const defaultProvider = getDefaultProviderName();
  const all = getAvailableProviders();

  const order = [];
  const seen = new Set();

  const addIfNotSeen = (name) => {
    if (name && !seen.has(name)) {
      seen.add(name);
      order.push(name);
    }
  };

  addIfNotSeen(preferred);
  addIfNotSeen(defaultProvider);
  all.forEach(addIfNotSeen);

  return order;
}
