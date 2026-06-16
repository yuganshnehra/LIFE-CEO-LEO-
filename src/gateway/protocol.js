/**
 * Wire protocol for the Life CEO gateway.
 * Based on OpenClaw's WebSocket JSON protocol.
 *
 * Frame types:
 *   connect   → hello-ok / hello-error
 *   req       → res
 *   event     (server-push, no response expected)
 */

import crypto from 'crypto';

// ── Frame Builders ──

export function buildConnectFrame(params = {}) {
  return {
    type: 'connect',
    version: 1,
    params: {
      auth: params.auth || {},
      client: params.client || 'unknown',
      platform: params.platform || process.platform,
      deviceId: params.deviceId || crypto.randomUUID(),
      role: params.role || 'client',  // 'client' | 'node'
      ...params,
    },
  };
}

export function buildHelloOk(features = {}) {
  return {
    type: 'hello-ok',
    version: 1,
    features: {
      methods: ['health', 'status', 'send', 'agent', 'sessions.list', 'sessions.history', 'config.get'],
      events: ['agent', 'chat', 'presence', 'health', 'heartbeat'],
      ...features,
    },
  };
}

export function buildHelloError(reason) {
  return {
    type: 'hello-error',
    reason,
  };
}

export function buildRequest(method, params = {}) {
  return {
    type: 'req',
    id: crypto.randomUUID(),
    method,
    params,
  };
}

export function buildResponse(requestId, ok, payload) {
  const res = {
    type: 'res',
    id: requestId,
    ok,
  };
  if (ok) {
    res.payload = payload;
  } else {
    res.error = payload;
  }
  return res;
}

export function buildEvent(event, payload = {}, seq) {
  const frame = {
    type: 'event',
    event,
    payload,
  };
  if (seq !== undefined) frame.seq = seq;
  return frame;
}

// ── Frame Validation ──

const VALID_TYPES = new Set(['connect', 'req', 'res', 'event']);
const VALID_METHODS = new Set([
  'health',
  'status',
  'send',
  'agent',
  'agent.stop',
  'sessions.list',
  'sessions.history',
  'sessions.send',
  'sessions.new',
  'sessions.delete',
  'config.get',
  'config.patch',
  'channels.status',
  'tools.list',
  'skills.list',
  'memory.search',
  'memory.add',
]);

/**
 * Parse and validate an incoming WebSocket frame
 * @returns {{ valid: boolean, frame?: object, error?: string }}
 */
export function parseFrame(raw) {
  let frame;
  try {
    frame = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return { valid: false, error: 'Invalid JSON' };
  }

  if (!frame || typeof frame !== 'object') {
    return { valid: false, error: 'Frame must be an object' };
  }

  if (!VALID_TYPES.has(frame.type)) {
    return { valid: false, error: `Unknown frame type: ${frame.type}` };
  }

  // Type-specific validation
  switch (frame.type) {
    case 'connect':
      if (!frame.params) {
        return { valid: false, error: 'connect frame missing params' };
      }
      break;

    case 'req':
      if (!frame.id) {
        return { valid: false, error: 'req frame missing id' };
      }
      if (!frame.method) {
        return { valid: false, error: 'req frame missing method' };
      }
      if (!VALID_METHODS.has(frame.method)) {
        return { valid: false, error: `Unknown method: ${frame.method}` };
      }
      break;

    case 'res':
      if (!frame.id) {
        return { valid: false, error: 'res frame missing id' };
      }
      if (typeof frame.ok !== 'boolean') {
        return { valid: false, error: 'res frame missing ok boolean' };
      }
      break;

    case 'event':
      if (!frame.event) {
        return { valid: false, error: 'event frame missing event name' };
      }
      break;
  }

  return { valid: true, frame };
}

/**
 * Serialize a frame to JSON string for sending
 */
export function serializeFrame(frame) {
  return JSON.stringify(frame);
}
