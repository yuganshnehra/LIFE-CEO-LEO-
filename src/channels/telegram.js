/**
 * Telegram Channel — Bot via grammY
 */
let Bot = null;
let bot = null;
let _messageHandler = null;
let _connected = false;

const telegramChannel = {
  async init(config) {
    if (!config.botToken) {
      console.warn('⚠️  Telegram: No bot token configured');
      return;
    }
    try {
      const grammy = await import('grammy');
      Bot = grammy.Bot;
    } catch {
      console.warn('⚠️  grammy not installed. Run: npm install grammy');
      return;
    }

    bot = new Bot(config.botToken);
    const allowedUsers = config.allowedUsers || [];

    bot.on('message:text', async (ctx) => {
      const userId = String(ctx.from.id);
      const userName = ctx.from.first_name || ctx.from.username || 'User';

      // DM policy check
      if (allowedUsers.length > 0 && !allowedUsers.includes(userId) && !allowedUsers.includes(ctx.from.username)) {
        if (config.dmPolicy === 'closed') return;
        if (config.dmPolicy === 'pairing') {
          await ctx.reply('🔒 You are not authorized. Ask the admin to add your user ID: ' + userId);
          return;
        }
      }

      if (_messageHandler) {
        await _messageHandler({
          userId,
          userName,
          text: ctx.message.text,
          replyFn: async (text) => {
            // Split long messages (Telegram limit ~4096)
            const chunks = splitMessage(text, 4000);
            for (const chunk of chunks) {
              await ctx.reply(chunk, { parse_mode: 'Markdown' }).catch(() =>
                ctx.reply(chunk) // Fallback without markdown if parsing fails
              );
            }
          },
          metadata: { chatId: ctx.chat.id, messageId: ctx.message.message_id },
        });
      }
    });

    // Start polling
    bot.start({ onStart: () => { _connected = true; console.log('🤖 Telegram bot started'); } });
    bot.catch((err) => console.error('Telegram error:', err.message));
  },

  onMessage(handler) { _messageHandler = handler; },
  isConnected() { return _connected; },

  async send(userId, text) {
    if (!bot) throw new Error('Telegram not initialized');
    const chunks = splitMessage(text, 4000);
    for (const chunk of chunks) {
      await bot.api.sendMessage(userId, chunk);
    }
  },

  async stop() {
    if (bot) { await bot.stop(); _connected = false; }
  },
};

function splitMessage(text, maxLen) {
  if (text.length <= maxLen) return [text];
  const chunks = [];
  let remaining = text;
  while (remaining.length > 0) {
    let splitAt = maxLen;
    if (remaining.length > maxLen) {
      const lastNewline = remaining.lastIndexOf('\n', maxLen);
      if (lastNewline > maxLen * 0.5) splitAt = lastNewline;
    }
    chunks.push(remaining.slice(0, splitAt));
    remaining = remaining.slice(splitAt);
  }
  return chunks;
}

export default telegramChannel;
