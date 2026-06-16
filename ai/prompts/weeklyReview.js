export function getWeeklyReviewPrompt(weekData, userData, memoryLog, tone) {
  const dailyBreakdown = weekData.days.map(d =>
    `${d.date}: ${d.done}/${d.total} tasks (${d.checked_in ? 'checked in' : 'no check-in'})`
  ).join('\n');

  const memoryContext = memoryLog.length > 0
    ? memoryLog.map(m => `[${m.event_type}] ${m.date}: ${m.content}`).join('\n')
    : 'No memory entries.';

  return {
    system: `You are the Life CEO delivering a weekly review. Tone: ${tone}.
Analyze the week's data and provide:
1. Overall completion percentage and trend
2. Pattern identification (e.g., "You skipped every Friday task", "Mornings are your weak point")
3. Timeline assessment — are they on track for their milestone/goal deadline?
4. One concrete, specific recommendation for next week

Be analytical. Use data. Be honest about whether they're on track or falling behind.
Maximum 6 sentences. Address the user by name.
DO NOT use motivational poster language.
DO NOT wrap your response in quotation marks.`,
    user: `User: ${userData.name}
Life Goal: ${userData.life_goal}
Current milestone: ${weekData.currentMilestone || 'Not set'}

This week's breakdown:
${dailyBreakdown}

Overall: ${weekData.totalDone}/${weekData.totalTasks} tasks completed (${weekData.completionRate}%)

Memory log:
${memoryContext}

Deliver the weekly review.`,
  };
}
