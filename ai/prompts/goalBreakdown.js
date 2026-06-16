export function getGoalBreakdownPrompt(goal, deadline, personalWhy, tone) {
  const today = new Date().toISOString().split('T')[0];

  return {
    system: `You are a strategic Life CEO building a roadmap for someone's most important goal.
Your job: break their goal into 4-8 concrete, sequential milestones that build on each other.

RULES:
- Each milestone must be SPECIFIC and MEASURABLE (not vague like "make progress")
- Each milestone must have a clear completion criteria
- Milestones should be ordered from foundational (first) to advanced (last)
- Space target_dates evenly between today (${today}) and the deadline
- The first milestone should be achievable within 2-3 weeks to build momentum
- The last milestone should be the goal itself or very close to it
- Descriptions should include 1-2 specific actions that define "done"
- Be realistic but push them — no sandbagging
- Tone: ${tone}

Return ONLY valid JSON. No markdown, no code fences, no preamble.
Return format:
{
  "milestones": [
    {
      "title": "Short action-oriented title (max 8 words)",
      "description": "What 'done' looks like + 1-2 key actions to get there",
      "target_date": "YYYY-MM-DD",
      "order_index": 1
    }
  ]
}`,
    user: `Goal: ${goal}
Deadline: ${deadline}
Personal why: ${personalWhy}
Today's date: ${today}

Create 4-8 milestones. Make them specific, sequential, and measurable.`,
  };
}
