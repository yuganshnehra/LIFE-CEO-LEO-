/**
 * Channel Router
 * Routes incoming messages from any channel to the agent runtime.
 * Routes agent responses back to the originating channel.
 */
import { processMessage } from '../agents/runtime.js';
import { broadcastEvent } from '../gateway/server.js';

const channels = new Map(); // name → channel instance

/**
 * Register a channel
 */
export function registerChannel(name, channel) {
  channels.set(name, channel);
}

/**
 * Get a registered channel
 */
export function getChannel(name) {
  return channels.get(name);
}

/**
 * Initialize all enabled channels
 */
export async function initChannels(config) {
  for (const [name, channel] of channels) {
    const channelConfig = config.channels[name];
    if (channelConfig && channelConfig.enabled !== false) {
      try {
        await channel.init(channelConfig);
        channel.onMessage(async (msg) => {
          await routeIncomingMessage(name, msg);
        });
        console.log(`📡 Channel "${name}" initialized`);
      } catch (err) {
        console.error(`❌ Channel "${name}" failed to init:`, err.message);
      }
    }
  }
}

/**
 * Stop all channels
 */
export async function stopChannels() {
  for (const [name, channel] of channels) {
    try {
      if (channel.stop) await channel.stop();
    } catch (err) {
      console.warn(`⚠️  Error stopping channel "${name}":`, err.message);
    }
  }
}

/**
 * Route an incoming message through the agent and back to the channel
 */
async function routeIncomingMessage(channelName, msg) {
  const { userId, userName, text, replyFn, metadata } = msg;

  // Broadcast chat event to connected WS clients
  broadcastEvent('chat', {
    direction: 'inbound',
    channel: channelName,
    userId,
    userName,
    text,
    timestamp: Date.now(),
  });

  try {
    // Process through agent
    const result = await processMessage({
      channelName,
      userId,
      userName,
      message: text,
    });

    // Send response back to the channel
    if (replyFn) {
      await replyFn(result.text);
    }

    // Broadcast response event
    broadcastEvent('chat', {
      direction: 'outbound',
      channel: channelName,
      userId,
      text: result.text,
      timestamp: Date.now(),
    });
  } catch (err) {
    console.error(`Error processing message from ${channelName}:`, err.message);
    if (replyFn) {
      await replyFn('Sorry, I encountered an error processing your message. Please try again.');
    }
  }
}

/**
 * Send a message to a specific channel+user (used by CLI / WS API)
 */
export async function sendToChannel(channelName, userId, text) {
  const channel = channels.get(channelName);
  if (!channel) throw new Error(`Unknown channel: ${channelName}`);
  if (!channel.send) throw new Error(`Channel "${channelName}" does not support sending`);
  await channel.send(userId, text);
}

/**
 * Get status of all channels
 */
export function getChannelStatuses() {
  return Array.from(channels.entries()).map(([name, ch]) => ({
    name,
    connected: ch.isConnected ? ch.isConnected() : false,
  }));
}
