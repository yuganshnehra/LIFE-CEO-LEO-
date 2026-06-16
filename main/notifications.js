import { Notification } from 'electron';

let mainWindow = null;

export function initNotifications(window) {
  mainWindow = window;
}

function showNotification(title, body, route = null) {
  if (!Notification.isSupported()) {
    console.warn('Notifications not supported on this system');
    return;
  }

  const notification = new Notification({
    title,
    body,
    icon: undefined, // Could add an icon path here
    silent: false,
  });

  notification.on('click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
      if (route) {
        mainWindow.webContents.send('app:navigate', route);
      }
    }
  });

  notification.show();
}

export function notifyMorningBrief(name) {
  showNotification(
    'Life CEO — Morning Brief',
    `Good morning, ${name}. Your CEO has your daily orders.`,
    '/dashboard'
  );
}

export function notifyMiddayNudge(name, done, total) {
  const body = done === total && total > 0
    ? `${done}/${total} tasks done. Solid progress. Don't slow down.`
    : `${done}/${total} tasks done. Halfway through the day, ${name}. Move.`;
  showNotification('Life CEO — Midday Check', body, '/dashboard');
}

export function notifyCheckinReminder(name) {
  showNotification(
    'Life CEO — Check-In Time',
    `Time to check in with your CEO, ${name}. Don't ignore this.`,
    '/dashboard'
  );
}

export function notifyAutoCheckin(name) {
  showNotification(
    'Life CEO — Missed Check-In',
    `${name}. No check-in. Tasks marked as skipped. Your CEO noticed.`,
    '/dashboard'
  );
}

export function notifyWeeklyReview() {
  showNotification(
    'Life CEO — Weekly Review',
    'Your weekly performance review is ready. Face the numbers.',
    '/history'
  );
}

export function notifyWin(name, done, total) {
  showNotification(
    'Life CEO — All Tasks Complete',
    `${done}/${total} done. The CEO is watching. Keep it up.`,
    '/dashboard'
  );
}

export function notifyStreakMilestone(name, days) {
  showNotification(
    'Life CEO — Streak Milestone',
    `${days} days straight. You're no longer someone who quits. Don't ruin it.`,
    '/dashboard'
  );
}

export function notifyPartialFailure(name, done, skipped) {
  showNotification(
    'Life CEO — Tasks Incomplete',
    `${name}. ${done} task${done !== 1 ? 's' : ''} done. ${skipped} skipped. Check in.`,
    '/dashboard'
  );
}

export function notifyFullFailure(name) {
  showNotification(
    'Life CEO — Zero Progress',
    `Zero tasks. Don't ignore this. Your goal isn't going to wait.`,
    '/dashboard'
  );
}
