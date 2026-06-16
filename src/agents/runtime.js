/**
 * Agent Runtime — Core agent loop
 * Receives messages, builds context, calls AI, executes tools, returns response.
 * Inspired by OpenClaw's agent-loop architecture.
 */
import fs from 'fs';
import path from 'path';
import { getConfig } from '../config/index.js';
import { chat as providerChat } from '../providers/index.js';
import { getOrCreateSession, addMessage, getMessages } from '../sessions/manager.js';
import { getToolDefinitions, executeTool } from '../tools/registry.js';

/**
 * Process an incoming message through the agent
 * @param {object} options
 * @param {string} options.channelName - Which channel the message came from
 * @param {string} options.userId - User identifier
 * @param {string} options.userName - Display name
 * @param {string} options.message - The user's message text
 * @param {string} [options.provider] - Specific provider to use
 * @param {boolean} [options.stream] - Stream the response
 * @param {function} [options.onChunk] - Streaming callback
 * @returns {Promise<{ text: string, toolResults?: Array, session: object }>}
 */
export async function processMessage(options) {
  const { channelName, userId, userName, message, provider, stream, onChunk } = options;
  const config = getConfig();

  // Get or create session
  const session = getOrCreateSession(channelName, userId);

  // Add user message to session
  addMessage(session.id, 'user', message, { userName });

  // Build system prompt
  const systemPrompt = buildSystemPrompt(config, userName);

  // Get conversation history
  const history = getMessages(session.id, 50);
  const messages = history.map(m => ({
    role: m.role,
    content: m.content,
  }));

  // Get available tools
  const tools = getToolDefinitions();

  // Agent loop — iterate tool calls
  let iterations = 0;
  const maxIterations = config.agent.maxToolCalls || 10;
  let finalText = '';
  const allToolResults = [];

  while (iterations < maxIterations) {
    iterations++;

    const result = await providerChat({
      systemPrompt,
      messages,
      tools: tools.length > 0 ? tools : undefined,
      provider,
      temperature: config.providers[config.providers.default]?.temperature,
      stream: iterations === 1 ? stream : false, // Only stream first iteration
      onChunk: iterations === 1 ? onChunk : undefined,
    });

    // If no tool calls, we're done
    if (!result.toolCalls || result.toolCalls.length === 0) {
      finalText = result.text;
      break;
    }

    // Execute tool calls
    messages.push({ role: 'assistant', content: result.text || '' });

    for (const toolCall of result.toolCalls) {
      try {
        const toolResult = await executeTool(toolCall.name, toolCall.arguments);
        allToolResults.push({ tool: toolCall.name, args: toolCall.arguments, result: toolResult });

        // Add tool result back to messages
        messages.push({
          role: 'user',
          content: `[Tool "${toolCall.name}" returned]: ${typeof toolResult === 'string' ? toolResult : JSON.stringify(toolResult)}`,
        });
      } catch (err) {
        messages.push({
          role: 'user',
          content: `[Tool "${toolCall.name}" error]: ${err.message}`,
        });
      }
    }

    // If we've reached max iterations, get a final response
    if (iterations >= maxIterations) {
      const final = await providerChat({ systemPrompt, messages, provider });
      finalText = final.text;
    }
  }

  // Add assistant response to session
  addMessage(session.id, 'assistant', finalText);

  return {
    text: finalText,
    toolResults: allToolResults,
    session: { id: session.id, messageCount: session.messages.length },
  };
}

/**
 * Build the system prompt from config + SOUL.md
 */
function buildSystemPrompt(config, userName) {
  const agent = config.agent || {};
  let prompt = '';

  // Try loading SOUL.md personality file
  if (agent.soulPath) {
    try {
      const soulPath = path.resolve(agent.soulPath);
      if (fs.existsSync(soulPath)) {
        prompt = fs.readFileSync(soulPath, 'utf-8');
      }
    } catch {}
  }

  // Override with explicit system prompt if set
  if (agent.systemPrompt) {
    prompt = agent.systemPrompt;
  }

  // Default prompt if nothing else
  if (!prompt) {
    prompt = buildDefaultPrompt(agent, userName);
  }

  return prompt;
}

function buildDefaultPrompt(agent, userName) {
  const name = agent.name || 'Life CEO';
  const personality = agent.personality || 'balanced';

  return `You are ${name}, a powerful personal AI assistant.

Your user is ${userName || 'the user'}.

Personality: ${personality}

Core capabilities:
- Answer questions with accurate, helpful information
- Execute shell commands when asked (with user approval)
- Search the web for current information
- Read and write files
- Generate images
- Schedule recurring tasks
- Remember context across conversations

Guidelines:
- Be concise but thorough
- Use markdown formatting for clarity
- When using tools, explain what you're doing
- Ask for clarification when the request is ambiguous
- Respect user privacy and security
- Be proactive — suggest next steps when appropriate

You can communicate across multiple channels: WhatsApp, Telegram, Discord, Slack, and web chat.`;
}
