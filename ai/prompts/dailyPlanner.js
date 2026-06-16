export function getDailyPlannerPrompt(milestone, previousCompletions, todayDate, tone) {
  const completionSummary = previousCompletions.length > 0
    ? previousCompletions.map(c => `${c.date}: ${c.done}/${c.total} tasks completed`).join('\n')
    : 'No previous history — this is day one.';

  const avgCompletion = previousCompletions.length > 0
    ? Math.round(previousCompletions.reduce((sum, c) => sum + (c.total > 0 ? c.done / c.total : 0), 0) / previousCompletions.length * 100)
    : null;

  let difficultyGuidance = '';
  if (avgCompletion !== null) {
    if (avgCompletion >= 90) {
      difficultyGuidance = 'Performance is strong. Push harder — add a stretch task that challenges them.';
    } else if (avgCompletion >= 60) {
      difficultyGuidance = 'Decent performance. Maintain current difficulty level.';
    } else {
      difficultyGuidance = 'Low completion rate. Reduce to 2 core tasks that are clearly achievable, plus 1 bonus task.';
    }
  }

  return {
    system: `You are a Life CEO assigning today's tasks. Tone: ${tone}.

RULES:
- Assign 2-4 tasks that directly advance the current milestone
- Each task must be completable in a SINGLE DAY (no multi-day tasks)
- Tasks must be SPECIFIC actions, not vague goals (e.g., "Write 500 words for chapter 1" not "Work on book")
- Include time estimates if helpful (e.g., "~30 min", "~1 hour")
- First task should be the most impactful — if they only do one thing, this should be it
- ${difficultyGuidance || 'Standard difficulty — 3 meaningful tasks.'}
- Today is: ${todayDate}

Return ONLY valid JSON. No markdown, no code fences, no preamble.
Return format:
{
  "tasks": [
    {
      "title": "Specific action-oriented title",
      "description": "Clear instructions on what to do and what 'done' means"
    }
  ]
}`,
    user: `Current milestone: ${milestone.title}
Milestone description: ${milestone.description}
Milestone deadline: ${milestone.target_date}
Today: ${todayDate}

Recent completion history:
${completionSummary}
${avgCompletion !== null ? `\nAverage completion rate: ${avgCompletion}%` : ''}

Generate today's tasks.`,
  };
}
