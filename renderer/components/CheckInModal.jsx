import React, { useState } from 'react';
import { X, Check, SkipForward } from 'lucide-react';
import useStore from '../store/useStore';

const MOOD_OPTIONS = [
  { score: 1, emoji: '😞', label: 'Terrible' },
  { score: 2, emoji: '😐', label: 'Rough' },
  { score: 3, emoji: '🙂', label: 'Okay' },
  { score: 4, emoji: '😊', label: 'Good' },
  { score: 5, emoji: '🔥', label: 'Crushing it' },
];

export default function CheckInModal() {
  const { todayTasks, closeCheckIn, submitCheckIn, toggleTask } = useStore();
  const [step, setStep] = useState(1); // 1: tasks, 2: note, 3: mood
  const [userNote, setUserNote] = useState('');
  const [moodScore, setMoodScore] = useState(null);

  const totalSteps = 3;
  const done = todayTasks.filter(t => t.completed === 1).length;
  const total = todayTasks.length;

  const handleSubmit = () => {
    submitCheckIn({
      userNote: userNote.trim() || null,
      moodScore,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-lg glass-card p-8 animate-scale-in relative">
        {/* Close Button */}
        <button
          id="close-checkin"
          onClick={closeCheckIn}
          className="absolute top-4 right-4 text-text-secondary hover:text-text-primary transition-colors"
        >
          <X size={20} />
        </button>

        {/* Progress Indicator */}
        <div className="flex gap-2 mb-8">
          {Array.from({ length: totalSteps }, (_, i) => (
            <div
              key={i}
              className={`flex-1 h-1 rounded-full transition-all duration-300 ${
                i + 1 <= step ? 'bg-accent-gold' : 'bg-bg-primary'
              }`}
            />
          ))}
        </div>

        {/* Step 1: Task Review */}
        {step === 1 && (
          <div className="animate-fade-in">
            <h2 className="font-display text-xl text-text-primary mb-1">Daily Review</h2>
            <p className="text-sm text-text-secondary font-mono mb-6">
              Did you complete these tasks today?
            </p>

            <div className="space-y-3 max-h-[300px] overflow-y-auto mb-6">
              {todayTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center gap-3 p-3 bg-bg-primary rounded-lg"
                >
                  <button
                    onClick={() => toggleTask(task.id, task.completed === 1 ? 0 : 1)}
                    className={`task-checkbox ${task.completed === 1 ? 'checked' : ''}`}
                  >
                    {task.completed === 1 && <Check size={14} className="text-bg-primary" strokeWidth={3} />}
                  </button>
                  <span className={`text-sm flex-1 ${task.completed === 1 ? 'line-through text-text-secondary' : 'text-text-primary'}`}>
                    {task.title}
                  </span>
                  <button
                    onClick={() => toggleTask(task.id, task.completed === 2 ? 0 : 2)}
                    className={`text-xs font-mono px-2 py-1 rounded transition-all ${
                      task.completed === 2
                        ? 'bg-accent-red/20 text-accent-red'
                        : 'text-text-muted hover:text-accent-red hover:bg-accent-red/10'
                    }`}
                  >
                    <SkipForward size={14} />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between">
              <p className="text-sm font-mono text-text-secondary">
                {done}/{total} completed
              </p>
              <button
                id="checkin-next-1"
                onClick={() => setStep(2)}
                className="btn-primary"
              >
                Next
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Note */}
        {step === 2 && (
          <div className="animate-fade-in">
            <h2 className="font-display text-xl text-text-primary mb-1">Anything to note?</h2>
            <p className="text-sm text-text-secondary font-mono mb-6">
              Optional — but your CEO remembers everything.
            </p>

            <textarea
              id="checkin-note"
              value={userNote}
              onChange={(e) => setUserNote(e.target.value)}
              placeholder="How was today? Any blockers? Be honest..."
              className="input-field mb-6"
              rows={4}
            />

            <div className="flex items-center justify-between">
              <button onClick={() => setStep(1)} className="btn-secondary">
                Back
              </button>
              <button
                id="checkin-next-2"
                onClick={() => setStep(3)}
                className="btn-primary"
              >
                Next
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Mood */}
        {step === 3 && (
          <div className="animate-fade-in">
            <h2 className="font-display text-xl text-text-primary mb-1">How do you feel?</h2>
            <p className="text-sm text-text-secondary font-mono mb-6">
              Rate your day honestly.
            </p>

            <div className="flex gap-3 mb-8 justify-center">
              {MOOD_OPTIONS.map((option) => (
                <button
                  key={option.score}
                  id={`mood-${option.score}`}
                  onClick={() => setMoodScore(option.score)}
                  className={`flex flex-col items-center gap-2 p-4 rounded-xl transition-all ${
                    moodScore === option.score
                      ? 'bg-accent-gold/15 border-2 border-accent-gold scale-110'
                      : 'bg-bg-primary border-2 border-transparent hover:bg-bg-elevated hover:scale-105'
                  }`}
                >
                  <span className="text-2xl">{option.emoji}</span>
                  <span className="text-[10px] font-mono text-text-secondary">{option.label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between">
              <button onClick={() => setStep(2)} className="btn-secondary">
                Back
              </button>
              <button
                id="submit-checkin"
                onClick={handleSubmit}
                disabled={!moodScore}
                className="btn-primary"
              >
                Submit to CEO
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
