/**
 * Session Manager
 * Handles per-channel, per-user conversation sessions with memory.
 */
import crypto from 'crypto';

const sessions = new Map(); // sessionId → session

/**
 * Get or create a session for a channel+user pair
 */
export function getOrCreateSession(channelName, userId) {
  const key = `${channelName}:${userId}`;

  for (const [id, session] of sessions) {
    if (session.key === key && session.active) {
      return session;
    }
  }

  // Create new session
  const session = {
    id: crypto.randomUUID(),
    key,
    channelName,
    userId,
    messages: [],
    metadata: {},
    createdAt: Date.now(),
    lastActiveAt: Date.now(),
    active: true,
  };

  sessions.set(session.id, session);
  return session;
}

/**
 * Add a message to a session
 */
export function addMessage(sessionId, role, content, metadata = {}) {
  const session = sessions.get(sessionId);
  if (!session) return;

  session.messages.push({
    id: crypto.randomUUID(),
    role,
    content,
    timestamp: Date.now(),
    ...metadata,
  });
  session.lastActiveAt = Date.now();

  // Auto-compact if too many messages
  if (session.messages.length > 100) {
    compactSession(sessionId);
  }
}

/**
 * Get session messages (for context window)
 */
export function getMessages(sessionId, limit = 50) {
  const session = sessions.get(sessionId);
  if (!session) return [];
  return session.messages.slice(-limit);
}

/**
 * Compact old messages into a summary
 */
export function compactSession(sessionId) {
  const session = sessions.get(sessionId);
  if (!session || session.messages.length <= 20) return;

  const toCompact = session.messages.slice(0, -20);
  const summary = `[Compacted ${toCompact.length} messages from earlier in the conversation]`;

  session.messages = [
    { id: crypto.randomUUID(), role: 'system', content: summary, timestamp: Date.now(), compacted: true },
    ...session.messages.slice(-20),
  ];
}

/**
 * List all sessions
 */
export function listSessions() {
  return Array.from(sessions.values()).map(s => ({
    id: s.id,
    channelName: s.channelName,
    userId: s.userId,
    messageCount: s.messages.length,
    createdAt: s.createdAt,
    lastActiveAt: s.lastActiveAt,
    active: s.active,
  }));
}

/**
 * Get session by ID
 */
export function getSession(sessionId) {
  return sessions.get(sessionId) || null;
}

/**
 * Create a new session (resets conversation)
 */
export function newSession(channelName, userId) {
  // Deactivate existing sessions for this channel+user
  const key = `${channelName}:${userId}`;
  for (const session of sessions.values()) {
    if (session.key === key) session.active = false;
  }
  return getOrCreateSession(channelName, userId);
}

/**
 * Delete a session
 */
export function deleteSession(sessionId) {
  return sessions.delete(sessionId);
}
