const { contextBridge, ipcRenderer } = require('electron');

// Secure API bridge — only expose specific IPC channels to the renderer
contextBridge.exposeInMainWorld('api', {
  // ── App ──
  isFirstRun: () => ipcRenderer.invoke('app:isFirstRun'),

  // ── Database: User ──
  getUser: () => ipcRenderer.invoke('db:getUser'),
  createUser: (data) => ipcRenderer.invoke('db:createUser', data),
  updateUser: (data) => ipcRenderer.invoke('db:updateUser', data),

  // ── Database: Milestones ──
  getMilestones: () => ipcRenderer.invoke('db:getMilestones'),
  createMilestones: (milestones) => ipcRenderer.invoke('db:createMilestones', milestones),
  updateMilestone: (id, data) => ipcRenderer.invoke('db:updateMilestone', id, data),
  getCurrentMilestone: () => ipcRenderer.invoke('db:getCurrentMilestone'),

  // ── Database: Tasks ──
  getTasksByDate: (date) => ipcRenderer.invoke('db:getTasksByDate', date),
  createTasks: (tasks, milestoneId, date) => ipcRenderer.invoke('db:createTasks', tasks, milestoneId, date),
  updateTask: (id, data) => ipcRenderer.invoke('db:updateTask', id, data),
  getRecentCompletions: (days) => ipcRenderer.invoke('db:getRecentCompletions', days),

  // ── Database: Check-ins ──
  getCheckins: (limit) => ipcRenderer.invoke('db:getCheckins', limit),
  getAllCheckins: () => ipcRenderer.invoke('db:getAllCheckins'),
  createCheckin: (data) => ipcRenderer.invoke('db:createCheckin', data),
  getCheckinByDate: (date) => ipcRenderer.invoke('db:getCheckinByDate', date),

  // ── Database: Memory ──
  getMemoryLog: (limit) => ipcRenderer.invoke('db:getMemoryLog', limit),
  addMemory: (data) => ipcRenderer.invoke('db:addMemory', data),

  // ── Database: Stats ──
  getStreakData: () => ipcRenderer.invoke('db:getStreakData'),

  // ── Database: Export/Reset ──
  exportData: () => ipcRenderer.invoke('db:exportData'),
  resetData: () => ipcRenderer.invoke('db:resetData'),

  // ── AI ──
  generateRoadmap: (data) => ipcRenderer.invoke('ai:generateRoadmap', data),
  generateDailyTasks: (data) => ipcRenderer.invoke('ai:generateDailyTasks', data),
  generateCEOResponse: (data) => ipcRenderer.invoke('ai:generateCEOResponse', data),
  generateWeeklyReview: (data) => ipcRenderer.invoke('ai:generateWeeklyReview', data),
  generateMorningBrief: (data) => ipcRenderer.invoke('ai:generateMorningBrief', data),
  chatWithCEO: (data) => ipcRenderer.invoke('ai:chatWithCEO', data),

  // ── Events from Main Process ──
  onNavigate: (callback) => {
    ipcRenderer.on('app:navigate', (_event, route) => callback(route));
  },
  onMorningBrief: (callback) => {
    ipcRenderer.on('app:morningBrief', (_event, data) => callback(data));
  },
  onWeeklyReview: (callback) => {
    ipcRenderer.on('app:weeklyReview', (_event, data) => callback(data));
  },

  // Cleanup listeners
  removeAllListeners: (channel) => {
    ipcRenderer.removeAllListeners(channel);
  },
});
