/**
 * Authentication and device pairing for the gateway.
 * Supports:
 *   - Shared-secret token auth
 *   - Device pairing with approval
 *   - Local loopback auto-approve
 */

import crypto from 'crypto';
import { getConfig } from '../config/index.js';

// In-memory paired devices store (persisted to DB in production)
const pairedDevices = new Map();
const pendingPairings = new Map();

/**
 * Generate a random auth token if none is configured
 */
export function ensureAuthToken() {
  const config = getConfig();
  if (!config.gateway.auth.token) {
    config.gateway.auth.token = crypto.randomBytes(32).toString('hex');
    console.log('🔑 Generated gateway auth token');
  }
  return config.gateway.auth.token;
}

/**
 * Validate a connect frame's auth credentials
 * @returns {{ authorized: boolean, reason?: string, deviceId?: string }}
 */
export function authenticateConnect(connectParams, remoteAddress) {
  const config = getConfig();
  const authMode = config.gateway.auth.mode;

  // No auth mode — allow all
  if (authMode === 'none') {
    return { authorized: true, deviceId: connectParams.deviceId };
  }

  // Token auth mode
  const expectedToken = config.gateway.auth.token;
  const providedToken = connectParams.auth?.token || connectParams.auth?.password;

  // Local loopback auto-approve (like OpenClaw)
  const isLocal = isLoopbackAddress(remoteAddress);
  if (isLocal && !expectedToken) {
    return { authorized: true, deviceId: connectParams.deviceId };
  }

  // If we have a token configured, require it
  if (expectedToken) {
    if (!providedToken) {
      return { authorized: false, reason: 'Missing auth token' };
    }
    // Constant-time comparison to prevent timing attacks
    if (!crypto.timingSafeEqual(
      Buffer.from(expectedToken),
      Buffer.from(providedToken.padEnd(expectedToken.length).slice(0, expectedToken.length))
    )) {
      return { authorized: false, reason: 'Invalid auth token' };
    }
  }

  return { authorized: true, deviceId: connectParams.deviceId };
}

/**
 * Check if a device is paired (approved)
 */
export function isDevicePaired(deviceId) {
  return pairedDevices.has(deviceId);
}

/**
 * Generate a pairing code for a new device
 */
export function generatePairingCode(deviceId, metadata = {}) {
  const code = Math.random().toString(36).substring(2, 8).toUpperCase();
  pendingPairings.set(code, {
    deviceId,
    metadata,
    createdAt: Date.now(),
    expiresAt: Date.now() + 5 * 60 * 1000, // 5 minutes
  });
  return code;
}

/**
 * Approve a pairing code
 */
export function approvePairing(code) {
  const pairing = pendingPairings.get(code);
  if (!pairing) return { success: false, reason: 'Unknown pairing code' };
  if (Date.now() > pairing.expiresAt) {
    pendingPairings.delete(code);
    return { success: false, reason: 'Pairing code expired' };
  }

  pairedDevices.set(pairing.deviceId, {
    ...pairing.metadata,
    pairedAt: Date.now(),
  });
  pendingPairings.delete(code);
  return { success: true, deviceId: pairing.deviceId };
}

/**
 * Get all pending pairings
 */
export function getPendingPairings() {
  // Clean expired
  for (const [code, pairing] of pendingPairings) {
    if (Date.now() > pairing.expiresAt) {
      pendingPairings.delete(code);
    }
  }
  return Array.from(pendingPairings.entries()).map(([code, p]) => ({
    code,
    deviceId: p.deviceId,
    metadata: p.metadata,
    expiresAt: p.expiresAt,
  }));
}

/**
 * Check if an address is loopback (local)
 */
function isLoopbackAddress(address) {
  if (!address) return false;
  return (
    address === '127.0.0.1' ||
    address === '::1' ||
    address === 'localhost' ||
    address === '::ffff:127.0.0.1'
  );
}
