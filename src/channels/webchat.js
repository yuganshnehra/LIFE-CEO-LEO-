/**
 * WebChat Channel — Built-in web chat served by the gateway
 * Messages arrive via the WS API 'send' method.
 */
let _messageHandler = null;

const webchatChannel = {
  async init() {
    // WebChat is always available — it uses the gateway WS API directly
    console.log('💬 WebChat channel ready');
  },

  onMessage(handler) { _messageHandler = handler; },
  isConnected() { return true; },

  /**
   * Called by the gateway 'send' method when a WS client sends a message
   */
  async handleWebMessage(userId, userName, text, sendResponseFn) {
    if (_messageHandler) {
      await _messageHandler({
        userId,
        userName: userName || 'WebChat User',
        text,
        replyFn: sendResponseFn,
        metadata: { source: 'webchat' },
      });
    }
  },

  async send(userId, text) {
    // WebChat sends are pushed via WS events — handled by gateway
    console.log(`[WebChat → ${userId}]: ${text.slice(0, 100)}...`);
  },

  async stop() {},
};

export default webchatChannel;
