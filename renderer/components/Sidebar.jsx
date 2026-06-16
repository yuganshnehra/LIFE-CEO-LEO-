import React from 'react';
import { LayoutDashboard, MessageSquare, BarChart3, Settings, Flame } from 'lucide-react';
import useStore from '../store/useStore';

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'ceo', label: 'CEO Chat', icon: MessageSquare },
  { id: 'history', label: 'History', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar() {
  const { currentPage, setPage, user, streakData } = useStore();

  return (
    <aside className="app-sidebar">
      {/* Logo */}
      <div className="px-6 mb-8">
        <h1 className="font-display text-xl text-accent-gold tracking-wide">LIFE CEO</h1>
        <p className="font-mono text-[10px] text-text-muted mt-1 uppercase tracking-widest">
          Accountability System
        </p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;
          return (
            <button
              key={item.id}
              id={`nav-${item.id}`}
              onClick={() => setPage(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-1 transition-all text-left text-sm font-medium ${
                isActive
                  ? 'bg-accent-gold/10 text-accent-gold'
                  : 'text-text-secondary hover:text-text-primary hover:bg-bg-elevated'
              }`}
            >
              <Icon size={18} strokeWidth={isActive ? 2.5 : 1.5} />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Streak Badge */}
      {streakData.currentStreak > 0 && (
        <div className="mx-4 mb-4 p-3 glass-card text-center">
          <div className="flex items-center justify-center gap-2 mb-1">
            <Flame size={16} className="text-accent-gold" />
            <span className="font-mono text-lg font-semibold text-accent-gold">
              {streakData.currentStreak}
            </span>
          </div>
          <p className="text-[11px] text-text-secondary font-mono">Day Streak</p>
        </div>
      )}

      {/* User Info */}
      {user && (
        <div className="px-4 py-4 border-t border-border-subtle">
          <p className="text-sm font-medium text-text-primary truncate">{user.name}</p>
          <p className="text-[11px] text-text-secondary font-mono mt-0.5 truncate">
            {user.days_remaining} days remaining
          </p>
        </div>
      )}
    </aside>
  );
}
