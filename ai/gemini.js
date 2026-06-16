import { GoogleGenAI } from '@google/genai';
import { getGoalBreakdownPrompt } from './prompts/goalBreakdown.js';
import { getDailyPlannerPrompt } from './prompts/dailyPlanner.js';
import { getAccountabilityPrompt } from './prompts/accountability.js';
import { getWeeklyReviewPrompt } from './prompts/weeklyReview.js';
import { getMorningBriefPrompt } from './prompts/morningBrief.js';
import { FALLBACK_MESSAGES } from '../shared/constants.js';

let ai = null;

export function initGemini(apiKey) {
  if (!apiKey) {
    console.warn('No Gemini API key provided. AI features will use fallback messages.');
    return;
  }
  ai = new GoogleGenAI({ apiKey });
}

// Helper: Call Gemini API with retry and fallback
async function callGemini(systemPrompt, userPrompt, expectJson = false) {
  if (!ai) {
    throw new Error('API_NOT_INITIALIZED');
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: userPrompt,
      config: {
        systemInstruction: systemPrompt,
        temperature: expectJson ? 0.7 : 0.9,
        maxOutputTokens: expectJson ? 2048 : 512,
      },
    });

    const text = response.text.trim();

    if (expectJson) {
      // Strip markdown code fences if present
      let cleaned = text;
      if (cleaned.startsWith('```json')) {
        cleaned = cleaned.slice(7);
      } else if (cleaned.startsWith('```')) {
        cleaned = cleaned.slice(3);
      }
      if (cleaned.endsWith('```')) {
        cleaned = cleaned.slice(0, -3);
      }
      return JSON.parse(cleaned.trim());
    }

    return text;
  } catch (error) {
    console.error('Gemini API error:', error.message);
    throw error;
  }
}

// Get a random fallback message based on tone
function getFallbackMessage(tone) {
  const messages = FALLBACK_MESSAGES[tone] || FALLBACK_MESSAGES.balanced;
  return messages[Math.floor(Math.random() * messages.length)];
}

/**
 * Generate a goal roadmap with 4-8 milestones
 */
export async function generateRoadmap(goal, deadline, personalWhy, tone = 'balanced') {
  const prompt = getGoalBreakdownPrompt(goal, deadline, personalWhy, tone);

  try {
    const result = await callGemini(prompt.system, prompt.user, true);
    return result.milestones || [];
  } catch (error) {
    console.error('Failed to generate roadmap:', error);
    // Return a basic default roadmap
    const startDate = new Date();
    const endDate = new Date(deadline);
    const totalDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
    const milestoneCount = 4;
    const interval = Math.floor(totalDays / milestoneCount);

    return Array.from({ length: milestoneCount }, (_, i) => {
      const targetDate = new Date(startDate);
      targetDate.setDate(targetDate.getDate() + interval * (i + 1));
      return {
        title: `Milestone ${i + 1}`,
        description: `Phase ${i + 1} of your goal: ${goal}`,
        target_date: targetDate.toISOString().split('T')[0],
        order_index: i + 1,
      };
    });
  }
}

/**
 * Generate 2-4 daily tasks based on current milestone
 */
export async function generateDailyTasks(milestone, previousCompletions, todayDate, tone = 'balanced') {
  const prompt = getDailyPlannerPrompt(milestone, previousCompletions, todayDate, tone);

  try {
    const result = await callGemini(prompt.system, prompt.user, true);
    return result.tasks || [];
  } catch (error) {
    console.error('Failed to generate daily tasks:', error);
    return [
      { title: 'Review your milestone progress', description: `Review progress on: ${milestone.title}` },
      { title: 'Take one concrete action', description: `Do something that directly moves you toward: ${milestone.description}` },
      { title: 'Plan tomorrow', description: 'Write down what you\'ll accomplish tomorrow toward your goal.' },
    ];
  }
}

/**
 * Generate CEO accountability response after check-in
 */
export async function generateCEOResponse(userData, todayStats, failureStreak, memoryLog, tone = 'balanced') {
  const prompt = getAccountabilityPrompt(userData, todayStats, failureStreak, memoryLog, tone);

  try {
    const result = await callGemini(prompt.system, prompt.user, false);
    return result;
  } catch (error) {
    console.error('Failed to generate CEO response:', error);
    return getFallbackMessage(tone);
  }
}

/**
 * Generate weekly review summary
 */
export async function generateWeeklyReview(weekData, userData, memoryLog, tone = 'balanced') {
  const prompt = getWeeklyReviewPrompt(weekData, userData, memoryLog, tone);

  try {
    const result = await callGemini(prompt.system, prompt.user, false);
    return result;
  } catch (error) {
    console.error('Failed to generate weekly review:', error);
    return getFallbackMessage(tone);
  }
}

/**
 * Generate morning brief message
 */
export async function generateMorningBrief(userData, todayTasks, currentStreak, tone = 'balanced') {
  const prompt = getMorningBriefPrompt(userData, todayTasks, currentStreak, tone);

  try {
    const result = await callGemini(prompt.system, prompt.user, false);
    return result;
  } catch (error) {
    console.error('Failed to generate morning brief:', error);
    return getFallbackMessage(tone);
  }
}

/**
 * Chat with the CEO — direct conversation
 */
export async function chatWithCEO(message, userData, memoryLog, conversationHistory, tone = 'balanced') {
  const memoryContext = memoryLog.length > 0
    ? memoryLog.map(m => `[${m.event_type}] ${m.date}: ${m.content}`).join('\n')
    : 'No memory entries.';

  const systemPrompt = `You are the Life CEO — a brutally honest, deeply invested personal accountability AI.
Tone: ${tone}. You're having a direct conversation with ${userData.name}.

Their goal: ${userData.life_goal}
Their why: ${userData.personal_why}
Days remaining: ${userData.days_remaining}

Memory log:
${memoryContext}

Stay in character. Be concise (2-4 sentences max per response).
If they try to reschedule or avoid tasks, push back unless they have a genuinely valid reason.
If they ask for advice, give specific, actionable guidance.
If they vent, acknowledge it briefly, then redirect to the goal.
Address them by name. DO NOT use quotation marks around your responses.`;

  const conversationContext = conversationHistory
    .map(msg => `${msg.role === 'user' ? userData.name : 'CEO'}: ${msg.content}`)
    .join('\n');

  const userPrompt = conversationContext
    ? `${conversationContext}\n${userData.name}: ${message}\nCEO:`
    : `${userData.name}: ${message}\nCEO:`;

  try {
    const result = await callGemini(systemPrompt, userPrompt, false);
    return result;
  } catch (error) {
    console.error('Failed to chat with CEO:', error);
    return getFallbackMessage(tone);
  }
}
