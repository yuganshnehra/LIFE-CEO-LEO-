/**
 * Discord Channel — Bot via discord.js
 */
let Client = null;
let GatewayIntentBits = null;
let client = null;
let _messageHandler = null;
let _connected = false;

const discordChannel = {
  async init(config) {
    if (!config.botToken) {
      console.warn('⚠️  Discord: No bot token configured');
      return;
    }
    try {
      const djs = await import('discord.js');
      Client = djs.Client;
      GatewayIntentBits = djs.GatewayIntentBits;
    } catch {
      console.warn('⚠️  discord.js not installed. Run: npm install discord.js');
      return;
    }

    client = new Client({
      intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent, GatewayIntentBits.DirectMessages],
    });

    client.on('ready', () => { _connected = true; console.log(`🤖 Discord bot logged in as ${client.user.tag}`); });

    client.on('messageCreate', async (message) => {
      if (message.author.bot) return;
      // Only respond to DMs or when mentioned
      const isDM = !message.guild;
      const mentioned = message.mentions.has(client.user);
      if (!isDM && !mentioned) return;

      const text = message.content.replace(/<@!?\d+>/g, '').trim();
      if (!text) return;

      if (_messageHandler) {
        await _messageHandler({
          userId: message.author.id,
          userName: message.author.displayName || message.author.username,
          text,
          replyFn: async (reply) => {
            const chunks = splitMsg(reply, 2000);
            for (const chunk of chunks) {
              await message.reply(chunk);
            }
          },
          metadata: { channelId: message.channel.id, guildId: message.guild?.id },
        });
      }
    });

    await client.login(config.botToken);
  },

  onMessage(handler) { _messageHandler = handler; },
  isConnected() { return _connected; },

  async send(channelId, text) {
    if (!client) throw new Error('Discord not initialized');
    const channel = await client.channels.fetch(channelId);
    if (channel) {
      const chunks = splitMsg(text, 2000);
      for (const chunk of chunks) await channel.send(chunk);
    }
  },

  async stop() {
    if (client) { await client.destroy(); _connected = false; }
  },
};

function splitMsg(text, max) {
  if (text.length <= max) return [text];
  const chunks = [];
  let rem = text;
  while (rem.length > 0) {
    let at = max;
    if (rem.length > max) { const nl = rem.lastIndexOf('\n', max); if (nl > max * 0.5) at = nl; }
    chunks.push(rem.slice(0, at));
    rem = rem.slice(at);
  }
  return chunks;
}

export default discordChannel;
