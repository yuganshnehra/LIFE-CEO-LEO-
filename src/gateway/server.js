/**
 * Life CEO Gateway Server
 * HTTP + WebSocket server — the central control plane.
 * Inspired by OpenClaw's gateway architecture.
 */

import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { getConfig } from '../config/index.js';
import { authenticateConnect, ensureAuthToken } from './auth.js';
import {
  parseFrame,
  serializeFrame,
  buildHelloOk,
  buildHelloError,
  buildResponse,
  buildEvent,
} from './protocol.js';

let server = null;
let wss = null;
const clients = new Map(); // ws → clientInfo
let eventSeq = 0;
let requestHandlers = new Map(); // method → handler function

/**
 * Register a method handler for incoming WS requests
 * @param {string} method - The method name (e.g. 'health', 'send', 'agent')
 * @param {function} handler - async (params, clientInfo) → payload
 */
export function registerMethod(method, handler) {
  requestHandlers.set(method, handler);
}

/**
 * Broadcast an event to all connected clients
 */
export function broadcastEvent(eventName, payload = {}) {
  eventSeq++;
  const frame = buildEvent(eventName, payload, eventSeq);
  const data = serializeFrame(frame);

  for (const [ws, client] of clients) {
    if (ws.readyState === WebSocket.OPEN && client.authenticated) {
      ws.send(data);
    }
  }
}

/**
 * Send an event to a specific client
 */
export function sendEvent(ws, eventName, payload = {}) {
  if (ws.readyState === WebSocket.OPEN) {
    eventSeq++;
    ws.send(serializeFrame(buildEvent(eventName, payload, eventSeq)));
  }
}

/**
 * Get connected client count
 */
export function getClientCount() {
  let count = 0;
  for (const [ws, client] of clients) {
    if (ws.readyState === WebSocket.OPEN && client.authenticated) count++;
  }
  return count;
}

/**
 * Start the gateway HTTP + WebSocket server
 */
export async function startGateway(options = {}) {
  const config = getConfig();
  const host = options.host || config.gateway.host;
  const port = options.port || config.gateway.port;

  // Ensure auth token exists
  ensureAuthToken();

  // Register built-in method handlers
  registerBuiltinMethods();

  // Create HTTP server
  server = http.createServer((req, res) => {
    handleHttpRequest(req, res);
  });

  // Create WebSocket server
  wss = new WebSocketServer({ server });

  wss.on('connection', (ws, req) => {
    const remoteAddress = req.socket.remoteAddress;
    handleNewConnection(ws, remoteAddress);
  });

  // Start listening
  return new Promise((resolve, reject) => {
    server.listen(port, host, () => {
      console.log(`🚀 Life CEO Gateway running on ${host}:${port}`);
      console.log(`   WebSocket: ws://${host}:${port}`);
      console.log(`   Health:    http://${host}:${port}/health`);
      resolve({ host, port, server, wss });
    });

    server.on('error', (err) => {
      console.error('❌ Gateway server error:', err.message);
      reject(err);
    });
  });
}

/**
 * Stop the gateway server
 */
export async function stopGateway() {
  if (wss) {
    // Close all WebSocket connections
    for (const [ws] of clients) {
      ws.close(1001, 'Gateway shutting down');
    }
    wss.close();
    wss = null;
  }

  if (server) {
    return new Promise((resolve) => {
      server.close(() => {
        console.log('🛑 Gateway server stopped');
        resolve();
      });
    });
  }
}

// ── HTTP Request Handler ──

function handleHttpRequest(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);

  // Health endpoint
  if (url.pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'ok',
      uptime: process.uptime(),
      clients: getClientCount(),
      version: '1.0.0',
    }));
    return;
  }

  // Status endpoint
  if (url.pathname === '/status') {
    const config = getConfig();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'ok',
      gateway: { host: config.gateway.host, port: config.gateway.port },
      providers: Object.entries(config.providers)
        .filter(([k]) => k !== 'default')
        .map(([name, cfg]) => ({
          name,
          configured: name === 'ollama' ? !!cfg.baseUrl : !!cfg.apiKey,
          model: cfg.model,
        })),
      channels: Object.entries(config.channels).map(([name, cfg]) => ({
        name,
        enabled: cfg.enabled,
      })),
      clients: getClientCount(),
    }));
    return;
  }

  // WebChat static files (served later in Phase 5)
  if (url.pathname.startsWith('/__lifeceo__/webchat')) {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<html><body><h1>Life CEO WebChat</h1><p>Coming soon...</p></body></html>');
    return;
  }

  // 404
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
}

// ── WebSocket Connection Handler ──

function handleNewConnection(ws, remoteAddress) {
  const clientInfo = {
    authenticated: false,
    deviceId: null,
    role: 'client',
    remoteAddress,
    connectedAt: Date.now(),
  };

  clients.set(ws, clientInfo);

  // Timeout: must send connect frame within 5 seconds
  const connectTimeout = setTimeout(() => {
    if (!clientInfo.authenticated) {
      ws.close(4001, 'Connect timeout');
      clients.delete(ws);
    }
  }, 5000);

  let isFirstMessage = true;

  ws.on('message', async (data) => {
    const { valid, frame, error } = parseFrame(data.toString());

    if (!valid) {
      ws.send(serializeFrame({ type: 'error', error }));
      if (isFirstMessage) {
        ws.close(4002, 'Invalid first frame');
        clients.delete(ws);
      }
      return;
    }

    // First frame MUST be connect
    if (isFirstMessage) {
      isFirstMessage = false;
      clearTimeout(connectTimeout);

      if (frame.type !== 'connect') {
        ws.send(serializeFrame(buildHelloError('First frame must be connect')));
        ws.close(4003, 'First frame must be connect');
        clients.delete(ws);
        return;
      }

      // Authenticate
      const authResult = authenticateConnect(frame.params, remoteAddress);
      if (!authResult.authorized) {
        ws.send(serializeFrame(buildHelloError(authResult.reason)));
        ws.close(4004, authResult.reason);
        clients.delete(ws);
        return;
      }

      // Mark as authenticated
      clientInfo.authenticated = true;
      clientInfo.deviceId = authResult.deviceId;
      clientInfo.role = frame.params.role || 'client';
      clientInfo.clientName = frame.params.client || 'unknown';

      // Send hello-ok
      ws.send(serializeFrame(buildHelloOk()));
      console.log(`🔗 Client connected: ${clientInfo.clientName} (${clientInfo.role}) from ${remoteAddress}`);
      return;
    }

    // Must be authenticated for all other frames
    if (!clientInfo.authenticated) {
      ws.send(serializeFrame({ type: 'error', error: 'Not authenticated' }));
      return;
    }

    // Handle request frames
    if (frame.type === 'req') {
      await handleRequest(ws, frame, clientInfo);
    }
  });

  ws.on('close', () => {
    clearTimeout(connectTimeout);
    if (clientInfo.authenticated) {
      console.log(`🔌 Client disconnected: ${clientInfo.clientName}`);
    }
    clients.delete(ws);
  });

  ws.on('error', (err) => {
    console.error('WebSocket error:', err.message);
    clients.delete(ws);
  });
}

// ── Request Handler ──

async function handleRequest(ws, frame, clientInfo) {
  const { id, method, params } = frame;
  const handler = requestHandlers.get(method);

  if (!handler) {
    ws.send(serializeFrame(buildResponse(id, false, `Unknown method: ${method}`)));
    return;
  }

  try {
    const result = await handler(params || {}, clientInfo);
    ws.send(serializeFrame(buildResponse(id, true, result)));
  } catch (err) {
    console.error(`Error handling method ${method}:`, err.message);
    ws.send(serializeFrame(buildResponse(id, false, err.message)));
  }
}

// ── Built-in Method Handlers ──

function registerBuiltinMethods() {
  // Health check
  registerMethod('health', async () => ({
    status: 'ok',
    uptime: process.uptime(),
    clients: getClientCount(),
  }));

  // Status
  registerMethod('status', async () => {
    const config = getConfig();
    return {
      uptime: process.uptime(),
      clients: getClientCount(),
      defaultProvider: config.providers.default,
      channels: Object.entries(config.channels).map(([name, cfg]) => ({
        name,
        enabled: cfg.enabled !== false,
      })),
    };
  });

  // Config get
  registerMethod('config.get', async () => {
    const config = getConfig();
    // Return config but redact sensitive fields
    const safe = JSON.parse(JSON.stringify(config));
    for (const p of Object.values(safe.providers || {})) {
      if (typeof p === 'object' && p.apiKey) {
        p.apiKey = p.apiKey ? '***configured***' : '';
      }
    }
    for (const c of Object.values(safe.channels || {})) {
      if (typeof c === 'object') {
        if (c.botToken) c.botToken = '***configured***';
        if (c.appToken) c.appToken = '***configured***';
      }
    }
    if (safe.gateway?.auth?.token) {
      safe.gateway.auth.token = '***configured***';
    }
    return safe;
  });

  // Channel status
  registerMethod('channels.status', async () => {
    const config = getConfig();
    return Object.entries(config.channels).map(([name, cfg]) => ({
      name,
      enabled: cfg.enabled !== false,
      connected: false, // Will be updated when channels are implemented
    }));
  });

  // Tools list
  registerMethod('tools.list', async () => {
    const config = getConfig();
    return {
      profile: config.tools.profile,
      allow: config.tools.allow,
      deny: config.tools.deny,
    };
  });

  // Sessions list (placeholder)
  registerMethod('sessions.list', async () => []);

  // Sessions history (placeholder)
  registerMethod('sessions.history', async (params) => ({
    sessionId: params.sessionId,
    messages: [],
  }));
}
