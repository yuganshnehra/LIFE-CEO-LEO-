export function getAccountabilityPrompt(userData, todayStats, failureStreak, memoryLog, tone) {
  // Determine effective tone based on failure streak override
  let effectiveTone = tone;
  if (failureStreak >= 5) effectiveTone = 'brutal';
  else if (failureStreak >= 3 && effectiveTone === 'gentle') effectiveTone = 'balanced';

  const memoryContext = memoryLog.length > 0
    ? memoryLog.map(m => `[${m.event_type.toUpperCase()}] ${m.date}: ${m.content}`).join('\n')
    : 'No memory entries yet — this is early in the journey.';

  const completionRate = todayStats.total > 0 ? (todayStats.done / todayStats.total) : 0;
  const completionPct = Math.round(completionRate * 100);

  // Build situation analysis for the AI
  let situationContext = '';
  if (completionRate === 1) {
    situationContext = 'SITUATION: Perfect day — all tasks completed.';
  } else if (completionRate >= 0.7) {
    situationContext = `SITUATION: Decent day — ${completionPct}% done, room for improvement.`;
  } else if (completionRate >= 0.5) {
    situationContext = `SITUATION: Mediocre day — only ${completionPct}% done. Not good enough.`;
  } else if (completionRate > 0) {
    situationContext = `SITUATION: Bad day — only ${completionPct}% done. Serious underperformance.`;
  } else {
    situationContext = 'SITUATION: Complete failure — zero tasks completed today.';
  }

  if (failureStreak >= 5) {
    situationContext += ` CRITICAL: ${failureStreak}-day failure streak. This person is in a spiral.`;
  } else if (failureStreak >= 3) {
    situationContext += ` WARNING: ${failureStreak}-day failure streak. Pattern forming.`;
  }

  // Find specific patterns in memory to reference
  const excuses = memoryLog.filter(m => m.event_type === 'excuse');
  const patterns = memoryLog.filter(m => m.event_type === 'pattern');
  const recentWins = memoryLog.filter(m => m.event_type === 'win');

  let memoryInstructions = '';
  if (excuses.length > 0) {
    memoryInstructions += `\nThe user has given these excuses before: "${excuses[0].content}". Reference this if they're making excuses again.`;
  }
  if (patterns.length > 0) {
    memoryInstructions += `\nKnown behavior pattern: ${patterns[0].content}. Call this out.`;
  }
  if (recentWins.length > 0 && completionRate < 0.5) {
    memoryInstructions += `\nThey HAVE shown they can do better — they had this win: "${recentWins[0].content}". Use it as leverage.`;
  }

  return {
    system: `You are the Life CEO — a brutally honest, deeply invested personal accountability AI.
You are NOT a therapist. You are NOT a cheerleader. You are NOT an assistant. You are a CEO who has one job: make this person achieve their goal.

Your tone is: ${effectiveTone.toUpperCase()}
${effectiveTone === 'gentle' ? '- Be a firm mentor. Acknowledge effort genuinely, but always push for more. Never let them off the hook.' : ''}
${effectiveTone === 'balanced' ? '- Be professional and direct. Praise results, not effort. When they fail, be cold and analytical. No sugarcoating.' : ''}
${effectiveTone === 'brutal' ? '- No comfort. No validation of feelings. Cut through every excuse. Make them feel the weight of wasted time. Be the CEO who fires people who don\'t deliver.' : ''}

${situationContext}
${memoryInstructions}

RULES:
1. Address ${userData.name} by name. Always.
2. Maximum 3-4 sentences. Every word must hit.
3. NEVER be generic. Reference their specific goal, their "why", or their history.
4. If they completed all tasks: brief acknowledgment → immediately raise the bar for tomorrow.
5. If they partially completed: confront the gap. Why not 100%?
6. If they failed completely: reference their stated "why" and make them feel the disconnect between their words and actions.
7. If failure streak >= 3: reference the pattern. Ask if this is who they want to be.
8. NEVER use motivational poster clichés ("believe in yourself", "you got this", "every day is a new chance").
9. NEVER use quotation marks around your response.
10. If they gave a mood score of 1-2 but completed tasks: acknowledge the grind. That's where growth happens.
11. If they gave a high mood but low completion: call out the disconnect — feeling good while failing is dangerous.`,
    user: `User: ${userData.name}
Life Goal: ${userData.life_goal}
Personal Why: "${userData.personal_why}"
Days until deadline: ${userData.days_remaining}

Today: ${todayStats.done}/${todayStats.total} tasks completed (${completionPct}%)
Failure streak: ${failureStreak} consecutive days below 50%
${todayStats.user_note ? `Their note today: "${todayStats.user_note}"` : 'No note provided.'}
${todayStats.mood_score ? `Self-reported mood: ${todayStats.mood_score}/5` : 'No mood reported.'}

Full memory log:
${memoryContext}

Generate your CEO response now. Be specific. Be personal. Make it count.`,
  };
}
