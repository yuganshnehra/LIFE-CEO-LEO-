import cron from 'node-cron';
import {
  notifyMorningBrief,
  notifyMiddayNudge,
  notifyCheckinReminder,
  notifyAutoCheckin,
  notifyWeeklyReview,
} from './notifications.js';
import {
  getUser,
  getTasksByDate,
  createTasks,
  updateTask,
  createCheckin,
  addMemory,
  getCheckinByDate,
  getStreakData,
  getCurrentMilestone,
  getRecentCompletions,
  getMemoryLog,
} from './db/database.js';
import { generateMorningBrief, generateDailyTasks, generateWeeklyReview } from '../ai/gemini.js';
import { TASK_STATUS } from '../shared/constants.js';

let jobs = [];
let mainWindow = null;

function getTodayDate() {
  return new Date().toISOString().split('T')[0];
}

function parseCronTime(timeStr) {
  // timeStr is "HH:MM"
  const [hour, minute] = timeStr.split(':').map(Number);
  return { hour, minute };
}

export function initScheduler(window) {
  mainWindow = window;
  rescheduleAll();
}

export function rescheduleAll() {
  // Stop all existing jobs
  jobs.forEach(j => j.stop());
  jobs = [];

  const user = getUser();
  if (!user) return;

  const wakeTime = parseCronTime(user.wake_time || '07:00');
  const checkinTime = parseCronTime(user.checkin_time || '21:00');

  // Morning Brief — at user's wake time
  jobs.push(cron.schedule(`${wakeTime.minute} ${wakeTime.hour} * * *`, async () => {
    try {
      const userData = getUser();
      if (!userData) return;

      const today = getTodayDate();
      let todayTasks = getTasksByDate(today);

      // Generate tasks if none exist for today
      if (todayTasks.length === 0) {
        const milestone = getCurrentMilestone();
        if (milestone) {
          const completions = getRecentCompletions(7);
          const newTasks = await generateDailyTasks(milestone, completions, today, userData.ceo_tone);
          todayTasks = createTasks(newTasks, milestone.id, today);
        }
      }

      const streakData = getStreakData();
      const brief = await generateMorningBrief(userData, todayTasks, streakData.currentStreak, userData.ceo_tone);

      notifyMorningBrief(userData.name);

      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('app:morningBrief', { message: brief, tasks: todayTasks });
      }
    } catch (error) {
      console.error('Morning brief job error:', error);
    }
  }));

  // Midday Nudge — 12:00 PM
  jobs.push(cron.schedule('0 12 * * *', () => {
    try {
      const userData = getUser();
      if (!userData) return;

      const tasks = getTasksByDate(getTodayDate());
      const done = tasks.filter(t => t.completed === TASK_STATUS.DONE).length;
      notifyMiddayNudge(userData.name, done, tasks.length);
    } catch (error) {
      console.error('Midday nudge error:', error);
    }
  }));

  // Check-in Reminder — 30 min before check-in time
  const reminderMinute = (checkinTime.minute + 30) % 60;
  const reminderHour = checkinTime.minute + 30 >= 60 ? checkinTime.hour : checkinTime.hour - 1;
  if (reminderHour >= 0) {
    jobs.push(cron.schedule(`${reminderMinute} ${reminderHour} * * *`, () => {
      try {
        const userData = getUser();
        if (!userData) return;
        notifyCheckinReminder(userData.name);
      } catch (error) {
        console.error('Check-in reminder error:', error);
      }
    }));
  }

  // Auto Check-in — 11:00 PM (mark unfinished tasks as skipped)
  jobs.push(cron.schedule('0 23 * * *', () => {
    try {
      const userData = getUser();
      if (!userData) return;

      const today = getTodayDate();
      const existingCheckin = getCheckinByDate(today);
      if (existingCheckin) return; // Already checked in

      const tasks = getTasksByDate(today);
      if (tasks.length === 0) return;

      // Mark incomplete tasks as skipped
      tasks.forEach(t => {
        if (t.completed === TASK_STATUS.PENDING) {
          updateTask(t.id, { completed: TASK_STATUS.SKIPPED });
        }
      });

      const done = tasks.filter(t => t.completed === TASK_STATUS.DONE).length;
      createCheckin({
        date: today,
        tasks_total: tasks.length,
        tasks_done: done,
        user_note: null,
        ceo_response: 'Auto check-in: You didn\'t show up. Tasks marked as skipped.',
        mood_score: null,
      });

      // Log failure pattern
      if (done === 0) {
        addMemory({
          event_type: 'failure',
          content: `Missed all ${tasks.length} tasks on ${today}. No check-in submitted.`,
          date: today,
        });
      }

      // Check for consecutive failure pattern
      const streakData = getStreakData();
      if (streakData.failureStreak >= 3) {
        addMemory({
          event_type: 'pattern',
          content: `${streakData.failureStreak} consecutive days of < 50% task completion.`,
          date: today,
        });
      }

      notifyAutoCheckin(userData.name);
    } catch (error) {
      console.error('Auto check-in error:', error);
    }
  }));

  // Weekly Review — Sunday 8:00 PM
  jobs.push(cron.schedule('0 20 * * 0', async () => {
    try {
      const userData = getUser();
      if (!userData) return;

      const completions = getRecentCompletions(7);
      const milestone = getCurrentMilestone();
      const memoryLog = getMemoryLog(10);

      const totalDone = completions.reduce((sum, c) => sum + c.done, 0);
      const totalTasks = completions.reduce((sum, c) => sum + c.total, 0);

      const weekData = {
        days: completions.map(c => ({
          date: c.date,
          done: c.done,
          total: c.total,
          checked_in: true,
        })),
        totalDone,
        totalTasks,
        completionRate: totalTasks > 0 ? Math.round((totalDone / totalTasks) * 100) : 0,
        currentMilestone: milestone ? milestone.title : null,
      };

      const review = await generateWeeklyReview(weekData, userData, memoryLog, userData.ceo_tone);

      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('app:weeklyReview', { message: review, data: weekData });
      }

      notifyWeeklyReview();
    } catch (error) {
      console.error('Weekly review error:', error);
    }
  }));

  console.log('Scheduler initialized with', jobs.length, 'jobs');
}

export function stopScheduler() {
  jobs.forEach(j => j.stop());
  jobs = [];
}
