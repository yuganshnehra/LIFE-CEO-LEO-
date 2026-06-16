import React from 'react';
import { Check, X } from 'lucide-react';

export default function TaskCard({ task, onToggle }) {
  const isDone = task.completed === 1;
  const isSkipped = task.completed === 2;

  const handleClick = () => {
    if (isSkipped) return;
    onToggle(task.id, isDone ? 0 : 1);
  };

  return (
    <div
      className={`group flex items-start gap-4 p-4 glass-card mb-3 transition-all duration-300 ${
        isDone ? 'opacity-60' : ''
      } ${isSkipped ? 'opacity-40 border-accent-red/30' : ''}`}
      style={{
        animation: 'slideUp 0.4s ease-out forwards',
      }}
    >
      {/* Checkbox */}
      <button
        id={`task-${task.id}`}
        onClick={handleClick}
        className={`task-checkbox mt-0.5 ${isDone ? 'checked' : ''} ${isSkipped ? 'skipped' : ''}`}
        disabled={isSkipped}
      >
        {isDone && <Check size={14} className="text-bg-primary" strokeWidth={3} />}
        {isSkipped && <X size={14} className="text-accent-red" strokeWidth={3} />}
      </button>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <h4
          className={`text-sm font-medium transition-all duration-300 ${
            isDone
              ? 'line-through text-text-secondary decoration-accent-green'
              : isSkipped
              ? 'line-through text-text-secondary decoration-accent-red'
              : 'text-text-primary'
          }`}
        >
          {task.title}
        </h4>
        {task.description && (
          <p className="text-xs text-text-secondary mt-1 font-mono leading-relaxed">
            {task.description}
          </p>
        )}
      </div>

      {/* Status Badge */}
      {isDone && (
        <span className="text-[10px] font-mono text-accent-green bg-accent-green/10 px-2 py-1 rounded-full uppercase tracking-wider">
          Done
        </span>
      )}
      {isSkipped && (
        <span className="text-[10px] font-mono text-accent-red bg-accent-red/10 px-2 py-1 rounded-full uppercase tracking-wider">
          Skipped
        </span>
      )}
    </div>
  );
}
