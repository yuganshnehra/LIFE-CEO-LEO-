/**
 * Default configuration schema for the Life CEO gateway.
 * Mirrors OpenClaw's config structure but simplified for our needs.
 */
export function getDefaultConfig() {
  return {
    // Gateway server settings
    gateway: {
      host: '127.0.0.1',
      port: 18789,
      auth: {
        mode: 'token',       // 'token' | 'none'
        token: '',           // Shared secret for WS auth (auto-generated if empty)
      },
    },

    // AI model providers
    providers: {
      default: 'gemini',     // Which provider to use by default
      gemini: {
        apiKey: '',
        model: 'gemini-2.0-flash',
        temperature: 0.9,
        maxOutputTokens: 4096,
      },
      openai: {
        apiKey: '',
        model: 'gpt-4o',
        temperature: 0.9,
        maxOutputTokens: 4096,
      },
      anthropic: {
        apiKey: '',
        model: 'claude-sonnet-4-20250514',
        temperature: 0.9,
        maxOutputTokens: 4096,
      },
      ollama: {
        baseUrl: 'http://localhost:11434',
        model: 'llama3.1',
        temperature: 0.9,
        maxOutputTokens: 4096,
      },
    },

    // Agent configuration
    agent: {
      name: 'Life CEO',
      personality: 'balanced',  // 'balanced' | 'tough' | 'kind' | 'drill-sergeant'
      soulPath: './SOUL.md',    // Path to personality file
      systemPrompt: '',         // Override system prompt (if set, ignores SOUL.md)
      thinkingLevel: 'normal',  // 'none' | 'normal' | 'high'
      maxToolCalls: 10,         // Max tool calls per turn
    },

    // Chat channels
    channels: {
      telegram: {
        enabled: false,
        botToken: '',
        allowedUsers: [],       // Telegram user IDs or usernames
        dmPolicy: 'pairing',   // 'pairing' | 'open' | 'closed'
      },
      discord: {
        enabled: false,
        botToken: '',
        allowedServers: [],
        dmPolicy: 'pairing',
      },
      whatsapp: {
        enabled: false,
        dmPolicy: 'pairing',
      },
      slack: {
        enabled: false,
        botToken: '',
        appToken: '',
        dmPolicy: 'pairing',
      },
      webchat: {
        enabled: true,          // WebChat is always available by default
      },
    },

    // Tool permissions
    tools: {
      profile: 'full',         // 'full' | 'coding' | 'messaging' | 'minimal'
      allow: [],                // Explicit allow list (overrides profile)
      deny: [],                 // Explicit deny list
      exec: {
        enabled: true,
        requireApproval: true,  // Ask before running shell commands
        allowedCommands: [],    // If set, only these commands are allowed
        deniedCommands: ['rm -rf', 'format', 'del /f'],
      },
      browser: {
        enabled: true,
      },
      webSearch: {
        enabled: true,
        provider: 'google',    // 'google' | 'brave' | 'duckduckgo'
      },
    },

    // Session and memory
    sessions: {
      maxHistoryMessages: 100,
      compactionThreshold: 50,  // Compact when history exceeds this
      memoryEnabled: true,
      dbPath: '',               // Auto-resolved if empty
    },

    // Scheduled tasks
    cron: {
      enabled: true,
      jobs: [],
    },

    // Skills
    skills: {
      paths: ['./skills'],
      builtin: ['accountability'],
    },

    // Logging
    logging: {
      level: 'info',           // 'debug' | 'info' | 'warn' | 'error'
      verbose: false,
    },
  };
}

/**
 * Validate a config object and return any error messages
 */
export function validateConfig(config) {
  const errors = [];

  // Check gateway port
  if (config.gateway?.port && (config.gateway.port < 1 || config.gateway.port > 65535)) {
    errors.push(`Invalid gateway port: ${config.gateway.port}`);
  }

  // Check at least one provider has an API key
  const providers = config.providers || {};
  const hasProvider = ['gemini', 'openai', 'anthropic'].some(
    p => providers[p]?.apiKey
  ) || providers.ollama?.baseUrl;

  if (!hasProvider) {
    errors.push('No AI provider configured. Set at least one API key in .env or config.yaml');
  }

  // Check default provider exists and is configured
  const defaultProvider = providers.default || 'gemini';
  if (defaultProvider !== 'ollama' && !providers[defaultProvider]?.apiKey) {
    errors.push(`Default provider "${defaultProvider}" has no API key configured`);
  }

  return errors;
}
