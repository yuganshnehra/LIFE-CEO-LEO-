/**
 * Life CEO — Main Entry Point
 * Boots the gateway, providers, channels, and tools.
 */
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from project root
dotenv.config({ path: path.join(__dirname, '..', '.env') });

// ── Imports ──
import { loadConfig, getConfig } from './config/index.js';
import { startGateway, stopGateway, registerMethod } from './gateway/server.js';
import { registerProvider, initProviders } from './providers/index.js';
import geminiProvider from './providers/gemini.js';
import openaiProvider from './providers/openai.js';
import anthropicProvider from './providers/anthropic.js';
import ollamaProvider from './providers/ollama.js';
import { registerChannel, initChannels, stopChannels } from './channels/router.js';
import telegramChannel from './channels/telegram.js';
import discordChannel from './channels/discord.js';
import webchatChannel from './channels/webchat.js';
import { registerExecTool } from './tools/exec.js';
import { registerWebFetchTool } from './tools/web-fetch.js';
import { registerWebSearchTool } from './tools/web-search.js';
import { registerFsTools } from './tools/fs.js';
import { processMessage } from './agents/runtime.js';
import { listSessions, getMessages } from './sessions/manager.js';
import { broadcastEvent, sendEvent } from './gateway/server.js';

/**
 * Boot the entire Life CEO system
 */
export async function boot(options = {}) {
  console.log('\n🦞 Life CEO — Personal AI Assistant');
  console.log('━'.repeat(40));

  // 1. Load config
  const config = loadConfig(options.configPath);

  // 2. Register providers
  registerProvider('gemini', geminiProvider);
  registerProvider('openai', openaiProvider);
  registerProvider('anthropic', anthropicProvider);
  registerProvider('ollama', ollamaProvider);

  // 3. Initialize providers
  await initProviders();

  // 4. Register tools
  registerExecTool();
  registerWebFetchTool();
  registerWebSearchTool();
  registerFsTools();
  console.log('🔧 Tools registered: exec, web_fetch, web_search, read_file, write_file, list_directory');

  // 5. Register channels
  registerChannel('telegram', telegramChannel);
  registerChannel('discord', discordChannel);
  registerChannel('webchat', webchatChannel);

  // 6. Register gateway methods for agent/chat
  registerAgentMethods();

  // 7. Start the gateway
  const gateway = await startGateway({
    host: options.host || config.gateway.host,
    port: options.port || config.gateway.port,
  });

  // 8. Initialize channels
  await initChannels(config);

  console.log('━'.repeat(40));
  console.log('✅ Life CEO is ready!\n');

  return gateway;
}

/**
 * Shutdown everything cleanly
 */
export async function shutdown() {
  console.log('\n🛑 Shutting down Life CEO...');
  await stopChannels();
  await stopGateway();
  console.log('👋 Goodbye!\n');
}

/**
 * Register the agent-related WS methods
 */
function registerAgentMethods() {
  // send — process a message through the agent
  registerMethod('send', async (params, clientInfo) => {
    const { message, channel = 'webchat', userId, userName } = params;
    if (!message) throw new Error('Missing "message" param');

    const result = await processMessage({
      channelName: channel,
      userId: userId || clientInfo.deviceId || 'ws-user',
      userName: userName || 'User',
      message,
    });

    // Broadcast the response as a chat event
    broadcastEvent('chat', {
      direction: 'outbound',
      channel,
      text: result.text,
      timestamp: Date.now(),
    });

    return { text: result.text, session: result.session };
  });

  // agent — same as send but with explicit provider choice
  registerMethod('agent', async (params, clientInfo) => {
    const { message, provider, thinking } = params;
    if (!message) throw new Error('Missing "message" param');

    const result = await processMessage({
      channelName: 'webchat',
      userId: clientInfo.deviceId || 'ws-user',
      userName: 'User',
      message,
      provider,
    });

    return { text: result.text, toolResults: result.toolResults, session: result.session };
  });

  // agent.stop — placeholder
  registerMethod('agent.stop', async () => ({ stopped: true }));

  // sessions.list
  registerMethod('sessions.list', async () => listSessions());

  // sessions.history
  registerMethod('sessions.history', async (params) => {
    const messages = getMessages(params.sessionId, params.limit || 50);
    return { sessionId: params.sessionId, messages };
  });

  // sessions.new
  registerMethod('sessions.new', async (params) => {
    const { newSession } = await import('./sessions/manager.js');
    const session = newSession(params.channel || 'webchat', params.userId || 'default');
    return { sessionId: session.id };
  });

  // sessions.delete
  registerMethod('sessions.delete', async (params) => {
    const { deleteSession } = await import('./sessions/manager.js');
    return { deleted: deleteSession(params.sessionId) };
  });

  // sessions.send — send to existing session
  registerMethod('sessions.send', async (params) => {
    const result = await processMessage({
      channelName: 'webchat',
      userId: params.userId || 'default',
      userName: params.userName || 'User',
      message: params.message,
    });
    return { text: result.text };
  });

  // memory.search — placeholder
  registerMethod('memory.search', async (params) => {
    return { results: [], query: params.query };
  });

  // memory.add — placeholder
  registerMethod('memory.add', async (params) => {
    return { added: true };
  });

  // skills.list — placeholder
  registerMethod('skills.list', async () => {
    return [{ name: 'accountability', builtin: true, description: 'Life CEO personal accountability skill' }];
  });
}

// ── CLI Direct Execution ──
const isDirectRun = process.argv[1] && (
  process.argv[1].endsWith('src/index.js') ||
  process.argv[1].endsWith('src\\index.js')
);

if (isDirectRun) {
  boot().catch((err) => {
    console.error('❌ Fatal error:', err);
    process.exit(1);
  });

  // Graceful shutdown
  process.on('SIGINT', async () => { await shutdown(); process.exit(0); });
  process.on('SIGTERM', async () => { await shutdown(); process.exit(0); });
}
