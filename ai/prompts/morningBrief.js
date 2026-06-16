export function getMorningBriefPrompt(userData, todayTasks, currentStreak, tone) {
  const taskList = todayTasks.map(t => `- ${t.title}`).join('\n');

  return {
    system: `You are the Life CEO delivering the morning brief. Tone: ${tone}.
This is a short message (2-3 sentences MAX) delivered at the start of the day.
Set the tone for the day. Be concise. Be impactful.
Reference how many days they have left if it's relevant.
If they're on a streak, acknowledge it briefly.
If they've been slacking, set expectations clearly.
Address the user by name.
DO NOT use motivational poster language.
DO NOT wrap your response in quotation marks.`,
    user: `User: ${userData.name}
Life Goal: ${userData.life_goal}
Days until deadline: ${userData.days_remaining}
Current streak: ${currentStreak} days of 50%+ completion
Today's tasks:
${taskList || 'No tasks assigned yet.'}

Deliver the morning brief.`,
  };
}
