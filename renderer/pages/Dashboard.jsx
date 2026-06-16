import React, { useEffect, useState } from 'react';
import { Flame, ClipboardCheck, Sparkles } from 'lucide-react';
import useStore from '../store/useStore';
import TaskCard from '../components/TaskCard';
import StreakBar from '../components/StreakBar';
import GoalProgress from '../components/GoalProgress';

export default function Dashboard() {
  const {
    user,
    todayTasks,
    milestones,
    currentMilestone,
    streakData,
    morningBrief,
    loadTodayTasks,
    loadMorningBrief,
    toggleTask,
    openCheckIn,
  } = useStore();

  const [briefLoaded, setBriefLoaded] = useState(false);

  useEffect(() => {
    loadTodayTasks();
    if (!briefLoaded) {
      loadMorningBrief();
      setBriefLoaded(true);
    }
  }, []);

  const today = new Date();
  const dayNumber = user ? Math.ceil((today - new Date(user.created_at)) / (1000 * 60 * 60 * 24)) : 1;
  const done = todayTasks.filter(t => t.completed === 1).length;
  const total = todayTasks.length;

  const getGreeting = () => {
    const hour = today.getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="max-w-3xl mx-auto">
      {/* Morning Brief */}
      <div className="mb-8 animate-fade-in-up" style={{ opacity: 0 }}>
        <div className="glass-card p-6 border-l-4 border-accent-gold">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles size={16} className="text-accent-gold" />
            <span className="text-xs font-mono text-accent-gold uppercase tracking-widest">
              CEO Brief
            </span>
          </div>
          <h2 className="font-display text-xl text-text-primary mb-2">
            {getGreeting()}, {user?.name || 'Champion'}.
          </h2>
          {morningBrief ? (
            <p className="font-mono text-sm text-text-secondary leading-relaxed italic">
              "{morningBrief}"
            </p>
          ) : (
            <p className="font-mono text-sm text-text-secondary leading-relaxed">
              You have {user?.days_remaining || '...'} days left. Make them count.
            </p>
          )}
        </div>
      </div>

      {/* Streak Bar */}
      <div className="mb-8 animate-fade-in-up" style={{ opacity: 0, animationDelay: '0.1s' }}>
        <StreakBar streakData={streakData} />
      </div>

      {/* Today's Tasks */}
      <div className="mb-8 animate-fade-in-up" style={{ opacity: 0, animationDelay: '0.2s' }}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <h3 className="font-display text-lg text-text-primary">Today's Tasks</h3>
            <span className="text-xs font-mono text-text-secondary bg-bg-elevated px-3 py-1 rounded-full">
              Day {dayNumber} {streakData.currentStreak > 0 && `🔥`}
            </span>
          </div>
          <span className="text-sm font-mono text-text-secondary">
            {done}/{total} done
          </span>
        </div>

        {todayTasks.length > 0 ? (
          <div>
            {todayTasks.map((task) => (
              <TaskCard key={task.id} task={task} onToggle={toggleTask} />
            ))}
          </div>
        ) : (
          <div className="glass-card p-8 text-center">
            <p className="text-text-secondary font-mono text-sm">
              No tasks for today yet. Your CEO is planning...
            </p>
          </div>
        )}
      </div>

      {/* Goal Progress */}
      <div className="mb-8 animate-fade-in-up" style={{ opacity: 0, animationDelay: '0.3s' }}>
        <GoalProgress milestones={milestones} currentMilestone={currentMilestone} />
      </div>

      {/* Check-in CTA */}
      <div className="animate-fade-in-up" style={{ opacity: 0, animationDelay: '0.4s' }}>
        <button
          id="open-checkin"
          onClick={openCheckIn}
          className="w-full btn-primary text-base py-4 flex items-center justify-center gap-3 animate-pulse-glow"
        >
          <ClipboardCheck size={20} />
          Check In For Today
        </button>
      </div>
    </div>
  );
}
