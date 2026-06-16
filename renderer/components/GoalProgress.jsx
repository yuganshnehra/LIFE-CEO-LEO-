import React from 'react';
import { Target, CheckCircle2 } from 'lucide-react';

export default function GoalProgress({ milestones, currentMilestone }) {
  if (!milestones || milestones.length === 0) return null;

  const completed = milestones.filter(m => m.completed).length;
  const total = milestones.length;
  const percentage = Math.round((completed / total) * 100);

  return (
    <div className="glass-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Target size={16} className="text-accent-gold" />
          <h3 className="text-sm font-semibold text-text-primary">Goal Progress</h3>
        </div>
        <span className="text-xs font-mono text-text-secondary">
          Milestone {completed + 1} of {total}
        </span>
      </div>

      {/* Progress Bar */}
      <div className="progress-track mb-4">
        <div
          className="progress-fill"
          style={{ width: `${percentage}%` }}
        />
      </div>

      {/* Current Milestone */}
      {currentMilestone && (
        <div className="bg-bg-primary rounded-lg p-3 mb-4">
          <p className="text-xs font-mono text-accent-gold uppercase tracking-wider mb-1">Current Target</p>
          <p className="text-sm font-medium text-text-primary">{currentMilestone.title}</p>
          {currentMilestone.description && (
            <p className="text-xs text-text-secondary mt-1 font-mono">{currentMilestone.description}</p>
          )}
          {currentMilestone.target_date && (
            <p className="text-[11px] text-text-muted mt-2 font-mono">
              Due: {new Date(currentMilestone.target_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </p>
          )}
        </div>
      )}

      {/* Milestone List */}
      <div className="space-y-2">
        {milestones.map((milestone, index) => (
          <div
            key={milestone.id}
            className={`flex items-center gap-3 text-xs font-mono py-1.5 ${
              milestone.completed ? 'text-accent-green' : 
              currentMilestone && milestone.id === currentMilestone.id ? 'text-accent-gold' :
              'text-text-muted'
            }`}
          >
            <CheckCircle2 
              size={14} 
              className={milestone.completed ? 'text-accent-green' : 'text-border-subtle'} 
              fill={milestone.completed ? 'currentColor' : 'none'}
            />
            <span className={milestone.completed ? 'line-through' : ''}>
              {milestone.title}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
