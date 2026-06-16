import { create } from 'zustand';

// Safe wrapper for window.api calls
function api() {
  if (!window.api) {
    throw new Error('Life CEO must run inside the Electron app. Use "npm run dev" to launch.');
  }
  return window.api;
}

const useStore = create((set, get) => ({
  // ── User State ──
  user: null,
  isFirstRun: true,
  isLoading: true,

  // ── Data State ──
  milestones: [],
  currentMilestone: null,
  todayTasks: [],
  checkins: [],
  memoryLog: [],
  streakData: { currentStreak: 0, bestStreak: 0, failureStreak: 0, totalCheckins: 0 },

  // ── UI State ──
  currentPage: 'loading',
  showCheckInModal: false,
  showCEOMessage: false,
  ceoMessage: '',
  ceoMessageType: 'neutral', // 'win' | 'fail' | 'neutral'
  morningBrief: '',
  isGenerating: false,
  onboardingStatus: 'idle', // 'idle' | 'generating' | 'error'
  onboardingError: '',

  // ── Initialize App ──
  initApp: async () => {
    try {
      if (!window.api) {
        console.warn('window.api not available — running outside Electron');
        set({ isLoading: false, isFirstRun: true, currentPage: 'onboarding' });
        return;
      }
      const firstRun = await api().isFirstRun();
      if (firstRun) {
        set({ isFirstRun: true, isLoading: false, currentPage: 'onboarding' });
      } else {
        const user = await api().getUser();
        const milestones = await api().getMilestones();
        const currentMilestone = await api().getCurrentMilestone();
        const streakData = await api().getStreakData();
        set({
          user,
          milestones,
          currentMilestone,
          streakData,
          isFirstRun: false,
          isLoading: false,
          currentPage: 'dashboard',
        });
        get().loadTodayTasks();
      }
    } catch (error) {
      console.error('Failed to initialize app:', error);
      set({ isLoading: false, currentPage: 'onboarding' });
    }
  },

  // ── Navigation ──
  setPage: (page) => set({ currentPage: page }),

  // ── Onboarding ──
  completeOnboarding: async (userData) => {
    try {
      set({ onboardingStatus: 'generating', onboardingError: '' });

      // Step 1: Create user in DB
      await api().createUser(userData);

      // Step 2: Generate roadmap (has built-in fallback)
      let milestones;
      try {
        milestones = await api().generateRoadmap({
          goal: userData.life_goal,
          deadline: userData.goal_deadline,
          personalWhy: userData.personal_why,
        });
      } catch (aiError) {
        console.warn('AI roadmap failed, using fallback:', aiError);
        // Create basic fallback milestones client-side
        const start = new Date();
        const end = new Date(userData.goal_deadline);
        const totalDays = Math.max(30, Math.ceil((end - start) / (1000 * 60 * 60 * 24)));
        const count = 4;
        const interval = Math.floor(totalDays / count);
        milestones = Array.from({ length: count }, (_, i) => {
          const d = new Date(start);
          d.setDate(d.getDate() + interval * (i + 1));
          return {
            title: `Phase ${i + 1}`,
            description: `Stage ${i + 1} toward your goal`,
            target_date: d.toISOString().split('T')[0],
            order_index: i + 1,
          };
        });
      }

      // Step 3: Store milestones
      if (!milestones || milestones.length === 0) {
        throw new Error('No milestones were generated. Please try again.');
      }
      const storedMilestones = await api().createMilestones(milestones);

      // Step 4: Load user + milestone data
      const user = await api().getUser();
      const currentMilestone = await api().getCurrentMilestone();

      // Step 5: Transition to dashboard
      set({
        user,
        milestones: storedMilestones,
        currentMilestone,
        isFirstRun: false,
        onboardingStatus: 'idle',
        onboardingError: '',
        currentPage: 'dashboard',
      });

      // Step 6: Load tasks for today
      get().loadTodayTasks();
    } catch (error) {
      console.error('Onboarding failed:', error);
      set({
        onboardingStatus: 'error',
        onboardingError: error.message || 'Something went wrong. Please try again.',
      });
    }
  },

  clearOnboardingError: () => set({ onboardingStatus: 'idle', onboardingError: '' }),

  // ── Task Management ──
  loadTodayTasks: async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      let tasks = await api().getTasksByDate(today);

      // If no tasks exist for today, generate them
      if (tasks.length === 0) {
        const milestone = await api().getCurrentMilestone();
        if (milestone) {
          const completions = await api().getRecentCompletions(7);
          let newTasks;
          try {
            newTasks = await api().generateDailyTasks({
              milestone,
              previousCompletions: completions,
              todayDate: today,
            });
          } catch (e) {
            console.warn('AI task generation failed, using defaults');
            newTasks = [
              { title: 'Review milestone progress', description: `Check progress on: ${milestone.title}` },
              { title: 'Take one meaningful action', description: `Move forward on: ${milestone.description}` },
            ];
          }
          tasks = await api().createTasks(newTasks, milestone.id, today);
        }
      }

      set({ todayTasks: tasks });
    } catch (error) {
      console.error('Failed to load tasks:', error);
    }
  },

  toggleTask: async (taskId, completed) => {
    try {
      await api().updateTask(taskId, { completed });
      const today = new Date().toISOString().split('T')[0];
      const tasks = await api().getTasksByDate(today);
      set({ todayTasks: tasks });
    } catch (error) {
      console.error('Failed to toggle task:', error);
    }
  },

  // ── Check-in ──
  openCheckIn: () => set({ showCheckInModal: true }),
  closeCheckIn: () => set({ showCheckInModal: false }),

  submitCheckIn: async (data) => {
    try {
      set({ isGenerating: true, showCheckInModal: false });

      const today = new Date().toISOString().split('T')[0];
      const tasks = get().todayTasks;
      const done = tasks.filter(t => t.completed === 1).length;
      const total = tasks.length;
      const completionRate = total > 0 ? done / total : 0;

      // Generate CEO response
      let ceoResponse;
      try {
        ceoResponse = await api().generateCEOResponse({
          todayStats: {
            done,
            total,
            user_note: data.userNote,
            mood_score: data.moodScore,
          },
        });
      } catch (e) {
        console.warn('CEO response generation failed, using fallback');
        ceoResponse = done === total
          ? 'Tasks done. Good. Now keep the momentum going tomorrow.'
          : `${done} of ${total}. You know this isn't enough. Tomorrow, do better.`;
      }

      // Save check-in
      await api().createCheckin({
        date: today,
        tasks_total: total,
        tasks_done: done,
        user_note: data.userNote || null,
        ceo_response: ceoResponse,
        mood_score: data.moodScore,
      });

      // Auto-populate memory log
      const streakData = await api().getStreakData();

      // Check for streak milestone
      if ([7, 14, 21, 30, 60, 90].includes(streakData.currentStreak)) {
        await api().addMemory({
          event_type: 'win',
          content: `Achieved ${streakData.currentStreak}-day streak on ${today}`,
          date: today,
        });
      }

      // Check for failure pattern
      if (streakData.failureStreak >= 3) {
        await api().addMemory({
          event_type: 'pattern',
          content: `${streakData.failureStreak} consecutive days with < 50% completion`,
          date: today,
        });
      }

      // Log excuse if user note contains excuse-like language
      if (data.userNote && /tired|busy|forgot|couldn't|can't|didn't|excuse|sorry|sick|lazy|hard|difficult|overwhelm/i.test(data.userNote)) {
        await api().addMemory({
          event_type: 'excuse',
          content: data.userNote,
          date: today,
        });
      }

      // Check milestone progress
      const currentMilestone = get().currentMilestone;
      if (currentMilestone) {
        const milestoneDate = new Date(currentMilestone.target_date);
        if (new Date(today) >= milestoneDate) {
          await api().addMemory({
            event_type: completionRate >= 0.5 ? 'win' : 'failure',
            content: `Milestone "${currentMilestone.title}" — ${completionRate >= 0.5 ? 'completed on time' : 'deadline passed, behind schedule'}`,
            date: today,
          });
          if (completionRate >= 0.5) {
            await api().updateMilestone(currentMilestone.id, { completed: 1 });
          }
        }
      }

      // Determine message type
      let messageType = 'neutral';
      if (completionRate >= 0.8) messageType = 'win';
      else if (completionRate < 0.5) messageType = 'fail';

      set({
        isGenerating: false,
        showCEOMessage: true,
        ceoMessage: ceoResponse,
        ceoMessageType: messageType,
        streakData,
      });

      // Refresh data
      const checkins = await api().getCheckins(30);
      const refreshedMilestone = await api().getCurrentMilestone();
      set({ checkins, currentMilestone: refreshedMilestone });
    } catch (error) {
      console.error('Check-in failed:', error);
      set({ isGenerating: false });
    }
  },

  closeCEOMessage: () => set({ showCEOMessage: false, ceoMessage: '', ceoMessageType: 'neutral' }),

  // ── Morning Brief ──
  loadMorningBrief: async () => {
    try {
      const brief = await api().generateMorningBrief();
      if (brief) {
        set({ morningBrief: brief });
      }
    } catch (error) {
      console.error('Failed to load morning brief:', error);
    }
  },

  // ── Data Refresh ──
  refreshData: async () => {
    try {
      const user = await api().getUser();
      const milestones = await api().getMilestones();
      const currentMilestone = await api().getCurrentMilestone();
      const streakData = await api().getStreakData();
      const checkins = await api().getCheckins(30);
      set({ user, milestones, currentMilestone, streakData, checkins });
    } catch (error) {
      console.error('Failed to refresh data:', error);
    }
  },

  // ── Settings ──
  updateSettings: async (settings) => {
    try {
      await api().updateUser(settings);
      const user = await api().getUser();
      set({ user });
    } catch (error) {
      console.error('Failed to update settings:', error);
    }
  },

  resetAllData: async () => {
    try {
      await api().resetData();
      set({
        user: null,
        milestones: [],
        currentMilestone: null,
        todayTasks: [],
        checkins: [],
        memoryLog: [],
        streakData: { currentStreak: 0, bestStreak: 0, failureStreak: 0, totalCheckins: 0 },
        isFirstRun: true,
        currentPage: 'onboarding',
        morningBrief: '',
        onboardingStatus: 'idle',
        onboardingError: '',
      });
    } catch (error) {
      console.error('Failed to reset data:', error);
    }
  },
}));

export default useStore;
