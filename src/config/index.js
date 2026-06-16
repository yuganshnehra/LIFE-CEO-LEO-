import fs from 'fs';
import path from 'path';
import yaml from 'yaml';
import { getDefaultConfig, validateConfig } from './schema.js';

let _config = null;
let _configPath = null;

/**
 * Load configuration from YAML file, merging with defaults.
 * Config search order: explicit path → env var → ~/.lifeceo/config.yaml → ./config.yaml
 */
export function loadConfig(explicitPath) {
  const searchPaths = [
    explicitPath,
    process.env.LIFECEO_CONFIG,
    path.join(process.env.HOME || process.env.USERPROFILE || '', '.lifeceo', 'config.yaml'),
    path.join(process.cwd(), 'config.yaml'),
  ].filter(Boolean);

  let rawConfig = {};

  for (const p of searchPaths) {
    if (fs.existsSync(p)) {
      try {
        const content = fs.readFileSync(p, 'utf-8');
        rawConfig = yaml.parse(content) || {};
        _configPath = p;
        console.log(`📋 Config loaded from: ${p}`);
        break;
      } catch (err) {
        console.warn(`⚠️  Failed to parse config at ${p}:`, err.message);
      }
    }
  }

  if (!_configPath) {
    console.log('📋 No config file found, using defaults');
  }

  // Merge with defaults
  _config = mergeDeep(getDefaultConfig(), rawConfig);

  // Override with environment variables
  applyEnvOverrides(_config);

  // Validate
  const errors = validateConfig(_config);
  if (errors.length > 0) {
    console.warn('⚠️  Config validation warnings:');
    errors.forEach(e => console.warn(`   - ${e}`));
  }

  return _config;
}

/**
 * Get current config (must call loadConfig first)
 */
export function getConfig() {
  if (!_config) {
    return loadConfig();
  }
  return _config;
}

/**
 * Get config path
 */
export function getConfigPath() {
  return _configPath;
}

/**
 * Update config at runtime and optionally save to disk
 */
export function updateConfig(patch, save = false) {
  _config = mergeDeep(_config, patch);

  if (save && _configPath) {
    const content = yaml.stringify(_config);
    fs.writeFileSync(_configPath, content, 'utf-8');
    console.log(`💾 Config saved to: ${_configPath}`);
  }

  return _config;
}

/**
 * Apply environment variable overrides to config
 */
function applyEnvOverrides(config) {
  // Model provider keys
  if (process.env.GEMINI_API_KEY) {
    config.providers.gemini.apiKey = process.env.GEMINI_API_KEY;
  }
  if (process.env.OPENAI_API_KEY) {
    config.providers.openai.apiKey = process.env.OPENAI_API_KEY;
  }
  if (process.env.ANTHROPIC_API_KEY) {
    config.providers.anthropic.apiKey = process.env.ANTHROPIC_API_KEY;
  }

  // Channel tokens
  if (process.env.TELEGRAM_BOT_TOKEN) {
    config.channels.telegram.botToken = process.env.TELEGRAM_BOT_TOKEN;
  }
  if (process.env.DISCORD_BOT_TOKEN) {
    config.channels.discord.botToken = process.env.DISCORD_BOT_TOKEN;
  }
  if (process.env.SLACK_BOT_TOKEN) {
    config.channels.slack.botToken = process.env.SLACK_BOT_TOKEN;
  }
  if (process.env.SLACK_APP_TOKEN) {
    config.channels.slack.appToken = process.env.SLACK_APP_TOKEN;
  }

  // Gateway
  if (process.env.LIFECEO_PORT) {
    config.gateway.port = parseInt(process.env.LIFECEO_PORT, 10);
  }
  if (process.env.LIFECEO_AUTH_TOKEN) {
    config.gateway.auth.token = process.env.LIFECEO_AUTH_TOKEN;
  }
}

/**
 * Deep merge two objects
 */
function mergeDeep(target, source) {
  const result = { ...target };
  for (const key of Object.keys(source)) {
    if (
      source[key] &&
      typeof source[key] === 'object' &&
      !Array.isArray(source[key]) &&
      target[key] &&
      typeof target[key] === 'object' &&
      !Array.isArray(target[key])
    ) {
      result[key] = mergeDeep(target[key], source[key]);
    } else {
      result[key] = source[key];
    }
  }
  return result;
}
