import React from 'react';
import { Flame, Trophy, TrendingUp } from 'lucide-react';

export default function StreakBar({ streakData }) {
  const { currentStreak, bestStreak, totalCheckins } = streakData;

  return (
    <div className="flex gap-4">
      {/* Current Streak */}
      <div className="flex-1 glass-card p-4">
        <div className="flex items-center gap-2 mb-2">
          <Flame size={16} className="text-accent-gold" />
          <span className="text-xs font-mono text-text-secondary uppercase tracking-wider">Current</span>
        </div>
        <p className="font-display text-2xl text-accent-gold">{currentStreak}</p>
        <p className="text-[11px] font-mono text-text-muted mt-1">
          {currentStreak === 1 ? 'day' : 'days'} streak
        </p>
      </div>

      {/* Best Streak */}
      <div className="flex-1 glass-card p-4">
        <div className="flex items-center gap-2 mb-2">
          <Trophy size={16} className="text-accent-green" />
          <span className="text-xs font-mono text-text-secondary uppercase tracking-wider">Best</span>
        </div>
        <p className="font-display text-2xl text-text-primary">{bestStreak}</p>
        <p className="text-[11px] font-mono text-text-muted mt-1">
          {bestStreak === 1 ? 'day' : 'days'} record
        </p>
      </div>

      {/* Total Check-ins */}
      <div className="flex-1 glass-card p-4">
        <div className="flex items-center gap-2 mb-2">
          <TrendingUp size={16} className="text-text-secondary" />
          <span className="text-xs font-mono text-text-secondary uppercase tracking-wider">Total</span>
        </div>
        <p className="font-display text-2xl text-text-primary">{totalCheckins}</p>
        <p className="text-[11px] font-mono text-text-muted mt-1">check-ins</p>
      </div>
    </div>
  );
}
