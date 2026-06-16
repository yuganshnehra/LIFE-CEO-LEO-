import { app, BrowserWindow, ipcMain, session } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables — must use explicit path because Electron's
// process.cwd() is NOT the project root (often C:\Windows\system32 on Windows).
dotenv.config({ path: path.join(__dirname, '..', '.env') });

// Import modules
import { initDatabase, closeDatabase } from './db/database.js';
import * as db from './db/database.js';
import { initGemini } from '../ai/gemini.js';
import * as ai from '../ai/gemini.js';
import { initNotifications } from './notifications.js';
import { initScheduler, stopScheduler, rescheduleAll } from './scheduler.js';

const isDev = !app.isPackaged;
let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#0a0a0f',
    titleBarStyle: 'hiddenInset',
    frame: process.platform === 'darwin' ? false : true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false, // Required for better-sqlite3 preload compatibility
      webSecurity: true,
    },
  });

  // Set Content Security Policy
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          isDev
            ? "default-src 'self' http://localhost:*; script-src 'self' 'unsafe-inline' http://localhost:*; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self' http://localhost:* ws://localhost:*;"
            : "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com;",
        ],
      },
    });
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Initialize notifications and scheduler with the window reference
  initNotifications(mainWindow);
  initScheduler(mainWindow);
}

// ────────────────────────────────────────────────────────
// IPC HANDLERS
// ────────────────────────────────────────────────────────

function registerIpcHandlers() {
  // ── App ──
  ipcMain.handle('app:isFirstRun', () => {
    return db.isFirstRun();
  });

  // ── User ──
  ipcMain.handle('db:getUser', () => {
    return db.getUser();
  });

  ipcMain.handle('db:createUser', (_event, data) => {
    return db.createUser(data);
  });

  ipcMain.handle('db:updateUser', (_event, data) => {
    db.updateUser(data);
    rescheduleAll(); // Reschedule when user settings change
    return true;
  });

  // ── Milestones ──
  ipcMain.handle('db:getMilestones', () => {
    return db.getMilestones();
  });

  ipcMain.handle('db:createMilestones', (_event, milestones) => {
    db.createMilestones(milestones);
    return db.getMilestones();
  });

  ipcMain.handle('db:updateMilestone', (_event, id, data) => {
    db.updateMilestone(id, data);
    return true;
  });

  ipcMain.handle('db:getCurrentMilestone', () => {
    return db.getCurrentMilestone();
  });

  // ── Tasks ──
  ipcMain.handle('db:getTasksByDate', (_event, date) => {
    return db.getTasksByDate(date);
  });

  ipcMain.handle('db:createTasks', (_event, tasks, milestoneId, date) => {
    return db.createTasks(tasks, milestoneId, date);
  });

  ipcMain.handle('db:updateTask', (_event, id, data) => {
    db.updateTask(id, data);
    return true;
  });

  ipcMain.handle('db:getRecentCompletions', (_event, days) => {
    return db.getRecentCompletions(days || 7);
  });

  // ── Check-ins ──
  ipcMain.handle('db:getCheckins', (_event, limit) => {
    return db.getCheckins(limit || 30);
  });

  ipcMain.handle('db:getAllCheckins', () => {
    return db.getAllCheckins();
  });

  ipcMain.handle('db:createCheckin', (_event, data) => {
    return db.createCheckin(data);
  });

  ipcMain.handle('db:getCheckinByDate', (_event, date) => {
    return db.getCheckinByDate(date);
  });

  // ── Memory ──
  ipcMain.handle('db:getMemoryLog', (_event, limit) => {
    return db.getMemoryLog(limit || 10);
  });

  ipcMain.handle('db:addMemory', (_event, data) => {
    db.addMemory(data);
    return true;
  });

  // ── Stats ──
  ipcMain.handle('db:getStreakData', () => {
    return db.getStreakData();
  });

  // ── Export/Reset ──
  ipcMain.handle('db:exportData', () => {
    return db.exportAllData();
  });

  ipcMain.handle('db:resetData', () => {
    db.resetAllData();
    return true;
  });

  // ── AI ──
  ipcMain.handle('ai:generateRoadmap', async (_event, data) => {
    const user = db.getUser();
    const tone = user ? user.ceo_tone : 'balanced';
    return await ai.generateRoadmap(data.goal, data.deadline, data.personalWhy, tone);
  });

  ipcMain.handle('ai:generateDailyTasks', async (_event, data) => {
    const user = db.getUser();
    const tone = user ? user.ceo_tone : 'balanced';
    return await ai.generateDailyTasks(data.milestone, data.previousCompletions || [], data.todayDate, tone);
  });

  ipcMain.handle('ai:generateCEOResponse', async (_event, data) => {
    const user = db.getUser();
    const tone = user ? user.ceo_tone : 'balanced';
    const memoryLog = db.getMemoryLog(10);
    const streakData = db.getStreakData();
    return await ai.generateCEOResponse(user, data.todayStats, streakData.failureStreak, memoryLog, tone);
  });

  ipcMain.handle('ai:generateWeeklyReview', async (_event, data) => {
    const user = db.getUser();
    const tone = user ? user.ceo_tone : 'balanced';
    const memoryLog = db.getMemoryLog(10);
    return await ai.generateWeeklyReview(data.weekData, user, memoryLog, tone);
  });

  ipcMain.handle('ai:generateMorningBrief', async () => {
    const user = db.getUser();
    if (!user) return null;
    const today = new Date().toISOString().split('T')[0];
    const tasks = db.getTasksByDate(today);
    const streakData = db.getStreakData();
    return await ai.generateMorningBrief(user, tasks, streakData.currentStreak, user.ceo_tone);
  });

  ipcMain.handle('ai:chatWithCEO', async (_event, data) => {
    const user = db.getUser();
    if (!user) return 'Set up your profile first.';
    const memoryLog = db.getMemoryLog(10);
    return await ai.chatWithCEO(data.message, user, memoryLog, data.history || [], user.ceo_tone);
  });
}

// ────────────────────────────────────────────────────────
// APP LIFECYCLE
// ────────────────────────────────────────────────────────

app.whenReady().then(() => {
  // Initialize database
  initDatabase();

  // Initialize Gemini AI — validate key loaded correctly
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('❌ GEMINI_API_KEY not found in .env file. Checked path:', path.join(__dirname, '..', '.env'));
    console.error('   AI features will use fallback messages.');
  } else {
    console.log('✅ Gemini API key loaded successfully (starts with:', apiKey.substring(0, 8) + '...)');
  }
  initGemini(apiKey);

  // Register IPC handlers
  registerIpcHandlers();

  // Create window
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  stopScheduler();
  closeDatabase();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  stopScheduler();
  closeDatabase();
});
