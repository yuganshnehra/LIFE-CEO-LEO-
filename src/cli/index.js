#!/usr/bin/env node
/**
 * Life CEO CLI
 * Usage:
 *   lifeceo gateway          — Start the gateway server
 *   lifeceo doctor           — Health check
 *   lifeceo message send     — Send a message
 *   lifeceo agent            — Run agent directly
 *   lifeceo status           — Show status
 *   lifeceo config           — Show configuration
 */
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });

const args = process.argv.slice(2);
const command = args[0];

async function main() {
  switch (command) {
    case 'gateway':
    case 'start':
      await startGateway();
      break;
    case 'doctor':
    case 'health':
      await checkHealth();
      break;
    case 'status':
      await showStatus();
      break;
    case 'message':
      if (args[1] === 'send') await sendMessage();
      else printHelp();
      break;
    case 'agent':
      await runAgent();
      break;
    case 'config':
      await showConfig();
      break;
    case 'version':
    case '-v':
    case '--version':
      console.log('Life CEO v1.0.0');
      break;
    default:
      printHelp();
  }
}

async function startGateway() {
  console.log('🦞 Starting Life CEO Gateway...\n');
  const { boot, shutdown } = await import('../index.js');
  await boot();
  process.on('SIGINT', async () => { await shutdown(); process.exit(0); });
  process.on('SIGTERM', async () => { await shutdown(); process.exit(0); });
}

async function checkHealth() {
  try {
    const res = await fetch('http://127.0.0.1:18789/health');
    const data = await res.json();
    console.log('✅ Gateway is healthy');
    console.log(`   Status: ${data.status}`);
    console.log(`   Uptime: ${Math.floor(data.uptime)}s`);
    console.log(`   Clients: ${data.clients}`);
  } catch {
    console.log('❌ Gateway is not running');
    console.log('   Start it with: lifeceo gateway');
  }
}

async function showStatus() {
  try {
    const res = await fetch('http://127.0.0.1:18789/status');
    const data = await res.json();
    console.log('📊 Life CEO Status\n');
    console.log(`Providers:`);
    for (const p of data.providers) {
      console.log(`  ${p.configured ? '✅' : '❌'} ${p.name} (${p.model})`);
    }
    console.log(`\nChannels:`);
    for (const c of data.channels) {
      console.log(`  ${c.enabled ? '✅' : '⬜'} ${c.name}`);
    }
    console.log(`\nClients: ${data.clients}`);
  } catch {
    console.log('❌ Gateway is not running');
  }
}

async function sendMessage() {
  const message = args.slice(2).join(' ') || args.find((a, i) => args[i - 1] === '--message');
  if (!message) {
    console.log('Usage: lifeceo message send <message>');
    console.log('   or: lifeceo message send --message "Hello"');
    return;
  }

  const WebSocket = (await import('ws')).default;
  const ws = new WebSocket('ws://127.0.0.1:18789');

  ws.on('open', () => {
    // Connect
    ws.send(JSON.stringify({ type: 'connect', version: 1, params: { client: 'cli', role: 'client' } }));
  });

  let connected = false;
  ws.on('message', (data) => {
    const frame = JSON.parse(data.toString());
    if (frame.type === 'hello-ok' && !connected) {
      connected = true;
      // Send the message
      ws.send(JSON.stringify({
        type: 'req', id: '1', method: 'send',
        params: { message, channel: 'webchat', userName: 'CLI User' },
      }));
    } else if (frame.type === 'res' && frame.id === '1') {
      if (frame.ok) {
        console.log('\n🤖 ' + frame.payload.text);
      } else {
        console.log('❌ Error:', frame.error);
      }
      ws.close();
    }
  });

  ws.on('error', () => {
    console.log('❌ Gateway is not running. Start it with: lifeceo gateway');
  });
}

async function runAgent() {
  const message = args.slice(1).join(' ');
  if (!message) {
    console.log('Usage: lifeceo agent <message>');
    return;
  }

  // Boot inline (no gateway required)
  const { loadConfig } = await import('../config/index.js');
  const { registerProvider, initProviders } = await import('../providers/index.js');
  const gemini = (await import('../providers/gemini.js')).default;
  const openai = (await import('../providers/openai.js')).default;
  const anthropic = (await import('../providers/anthropic.js')).default;
  const ollama = (await import('../providers/ollama.js')).default;
  const { registerExecTool } = await import('../tools/exec.js');
  const { registerWebFetchTool } = await import('../tools/web-fetch.js');
  const { registerWebSearchTool } = await import('../tools/web-search.js');
  const { registerFsTools } = await import('../tools/fs.js');
  const { processMessage } = await import('../agents/runtime.js');

  loadConfig();
  registerProvider('gemini', gemini);
  registerProvider('openai', openai);
  registerProvider('anthropic', anthropic);
  registerProvider('ollama', ollama);
  await initProviders();
  registerExecTool();
  registerWebFetchTool();
  registerWebSearchTool();
  registerFsTools();

  console.log('🤔 Thinking...\n');
  const result = await processMessage({
    channelName: 'cli',
    userId: 'cli-user',
    userName: 'CLI User',
    message,
  });

  console.log('🤖 ' + result.text);
}

async function showConfig() {
  const { loadConfig } = await import('../config/index.js');
  const config = loadConfig();
  // Redact secrets
  const safe = JSON.parse(JSON.stringify(config));
  for (const p of Object.values(safe.providers)) {
    if (typeof p === 'object' && p.apiKey) p.apiKey = p.apiKey ? '***' : '';
  }
  for (const c of Object.values(safe.channels)) {
    if (typeof c === 'object') {
      if (c.botToken) c.botToken = '***';
      if (c.appToken) c.appToken = '***';
    }
  }
  if (safe.gateway?.auth?.token) safe.gateway.auth.token = '***';
  console.log(JSON.stringify(safe, null, 2));
}

function printHelp() {
  console.log(`
🦞 Life CEO — Personal AI Assistant

Commands:
  lifeceo gateway          Start the gateway server
  lifeceo doctor           Check if the gateway is running
  lifeceo status           Show providers, channels, and clients
  lifeceo agent <msg>      Run agent directly (no gateway needed)
  lifeceo message send     Send a message via the gateway
  lifeceo config           Show current configuration
  lifeceo version          Show version

Environment Variables:
  GEMINI_API_KEY           Google Gemini API key
  OPENAI_API_KEY           OpenAI API key
  ANTHROPIC_API_KEY        Anthropic API key
  TELEGRAM_BOT_TOKEN       Telegram bot token
  DISCORD_BOT_TOKEN        Discord bot token
  LIFECEO_PORT             Gateway port (default: 18789)
  LIFECEO_AUTH_TOKEN       Gateway auth token
`);
}

main().catch((err) => {
  console.error('❌', err.message);
  process.exit(1);
});
