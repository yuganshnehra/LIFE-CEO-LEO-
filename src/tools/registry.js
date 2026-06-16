/**
 * Tool Registry
 * Manages available tools, permissions, and execution.
 */
import { getConfig } from '../config/index.js';

const tools = new Map(); // name → { definition, handler }

/**
 * Register a tool
 * @param {string} name
 * @param {object} definition - { description, parameters }
 * @param {function} handler - async (args) → result
 */
export function registerTool(name, definition, handler) {
  tools.set(name, { definition: { name, ...definition }, handler });
}

/**
 * Get tool definitions for AI function calling (respects allow/deny lists)
 */
export function getToolDefinitions() {
  const config = getConfig();
  const allow = config.tools?.allow || [];
  const deny = config.tools?.deny || [];

  return Array.from(tools.values())
    .filter(({ definition }) => {
      if (deny.includes(definition.name)) return false;
      if (allow.length > 0 && !allow.includes(definition.name)) return false;
      return true;
    })
    .map(({ definition }) => definition);
}

/**
 * Execute a tool by name
 */
export async function executeTool(name, args) {
  const tool = tools.get(name);
  if (!tool) throw new Error(`Unknown tool: ${name}`);

  const config = getConfig();
  if (config.tools?.deny?.includes(name)) {
    throw new Error(`Tool "${name}" is denied by configuration`);
  }

  console.log(`🔧 Executing tool: ${name}`, args);
  const result = await tool.handler(args);
  return result;
}

/**
 * List all registered tools
 */
export function listTools() {
  return Array.from(tools.values()).map(t => t.definition);
}
