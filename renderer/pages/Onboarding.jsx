import React, { useState } from 'react';
import { ArrowRight, ArrowLeft, User, Target, Heart, Calendar, Volume2, Clock, Loader2, AlertCircle } from 'lucide-react';
import useStore from '../store/useStore';

const STEPS = [
  { id: 'name', title: 'Identity', subtitle: 'Who are you?', icon: User },
  { id: 'goal', title: 'The Goal', subtitle: 'What will change your life?', icon: Target },
  { id: 'why', title: 'The Why', subtitle: 'Why does this matter?', icon: Heart },
  { id: 'deadline', title: 'The Deadline', subtitle: 'When will you achieve this?', icon: Calendar },
  { id: 'tone', title: 'CEO Tone', subtitle: 'How harsh should your CEO be?', icon: Volume2 },
  { id: 'schedule', title: 'Schedule', subtitle: 'When do you start your day?', icon: Clock },
];

const TONE_OPTIONS = [
  {
    value: 'gentle',
    emoji: '🤝',
    name: 'Mentor',
    description: "Supportive but direct. Won't let you quit.",
  },
  {
    value: 'balanced',
    emoji: '⚖️',
    name: 'Balanced',
    description: 'Warm when you win. Cold when you fail.',
  },
  {
    value: 'brutal',
    emoji: '🔥',
    name: 'Brutal',
    description: 'No excuses. No comfort. Results only.',
  },
];

export default function Onboarding() {
  const { completeOnboarding, onboardingStatus, onboardingError, clearOnboardingError } = useStore();
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState({
    name: '',
    life_goal: '',
    personal_why: '',
    goal_deadline: '',
    ceo_tone: 'balanced',
    wake_time: '07:00',
    checkin_time: '21:00',
  });

  const step = STEPS[currentStep];
  const isLastStep = currentStep === STEPS.length - 1;
  const isBuilding = onboardingStatus === 'generating';

  const canProceed = () => {
    switch (step.id) {
      case 'name': return formData.name.trim().length > 0;
      case 'goal': return formData.life_goal.trim().length > 10;
      case 'why': return formData.personal_why.trim().length > 5;
      case 'deadline': return formData.goal_deadline.length > 0;
      case 'tone': return true;
      case 'schedule': return true;
      default: return false;
    }
  };

  const handleNext = () => {
    if (isBuilding) return;
    if (onboardingError) clearOnboardingError();

    if (isLastStep) {
      completeOnboarding(formData);
    } else {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handleBack = () => {
    if (isBuilding) return;
    if (onboardingError) clearOnboardingError();
    if (currentStep > 0) setCurrentStep(prev => prev - 1);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && canProceed() && !isBuilding && step.id !== 'goal' && step.id !== 'why') {
      handleNext();
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary flex flex-col items-center justify-center p-8">
      {/* Header */}
      <div className="text-center mb-12 animate-fade-in">
        <h1 className="font-display text-3xl text-accent-gold mb-2">LIFE CEO</h1>
        <p className="font-mono text-xs text-text-secondary uppercase tracking-[0.3em]">
          Your accountability system awaits
        </p>
      </div>

      {/* Step Indicators */}
      <div className="flex gap-2 mb-10">
        {STEPS.map((s, i) => (
          <div
            key={s.id}
            className={`h-1 w-12 rounded-full transition-all duration-500 ${
              i < currentStep ? 'bg-accent-gold' :
              i === currentStep ? 'bg-accent-gold animate-pulse-glow' :
              'bg-bg-elevated'
            }`}
          />
        ))}
      </div>

      {/* Content Card */}
      <div className="w-full max-w-xl glass-card p-10 animate-fade-in" key={`step-${currentStep}`}>
        {/* Step Header */}
        <div className="flex items-center gap-3 mb-2">
          <step.icon size={20} className="text-accent-gold" />
          <span className="text-xs font-mono text-text-muted uppercase tracking-widest">
            Step {currentStep + 1} of {STEPS.length}
          </span>
        </div>
        <h2 className="font-display text-2xl text-text-primary mb-1">{step.title}</h2>
        <p className="text-sm text-text-secondary font-mono mb-8">{step.subtitle}</p>

        {/* Step Content */}
        {step.id === 'name' && (
          <div>
            <label className="block text-xs font-mono text-text-secondary mb-2 uppercase tracking-wider">
              What is your name?
            </label>
            <input
              id="input-name"
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              onKeyDown={handleKeyDown}
              className="input-field text-lg"
              placeholder="Enter your name"
              autoFocus
            />
          </div>
        )}

        {step.id === 'goal' && (
          <div>
            <label className="block text-xs font-mono text-text-secondary mb-2 uppercase tracking-wider">
              What is the one goal that, if you achieved it in the next 12 months, would change your life?
            </label>
            <textarea
              id="input-goal"
              value={formData.life_goal}
              onChange={(e) => setFormData({ ...formData, life_goal: e.target.value })}
              className="input-field text-base"
              placeholder="Be specific. Be ambitious. This is your North Star."
              rows={5}
              autoFocus
            />
          </div>
        )}

        {step.id === 'why' && (
          <div>
            <label className="block text-xs font-mono text-text-secondary mb-2 uppercase tracking-wider">
              Why does this matter to you? Be honest.
            </label>
            <textarea
              id="input-why"
              value={formData.personal_why}
              onChange={(e) => setFormData({ ...formData, personal_why: e.target.value })}
              className="input-field text-base"
              placeholder="This will be used to hold you accountable when you want to quit. Make it real."
              rows={5}
              autoFocus
            />
            <p className="text-[11px] text-text-muted font-mono mt-3 italic">
              ⚠️ Your CEO will reference this when you're slipping. Write something that hits.
            </p>
          </div>
        )}

        {step.id === 'deadline' && (
          <div>
            <label className="block text-xs font-mono text-text-secondary mb-2 uppercase tracking-wider">
              Target completion date
            </label>
            <input
              id="input-deadline"
              type="date"
              value={formData.goal_deadline}
              onChange={(e) => setFormData({ ...formData, goal_deadline: e.target.value })}
              onKeyDown={handleKeyDown}
              min={new Date().toISOString().split('T')[0]}
              className="input-field text-lg"
              autoFocus
            />
          </div>
        )}

        {step.id === 'tone' && (
          <div className="grid grid-cols-3 gap-4">
            {TONE_OPTIONS.map((option) => (
              <button
                key={option.value}
                id={`tone-${option.value}`}
                onClick={() => setFormData({ ...formData, ceo_tone: option.value })}
                className={`tone-card ${formData.ceo_tone === option.value ? 'selected' : ''}`}
              >
                <span className="text-3xl mb-3 block">{option.emoji}</span>
                <h3 className={`font-semibold text-sm mb-1 ${
                  formData.ceo_tone === option.value ? 'text-accent-gold' : 'text-text-primary'
                }`}>
                  {option.name}
                </h3>
                <p className="text-[11px] text-text-secondary font-mono leading-relaxed">
                  {option.description}
                </p>
              </button>
            ))}
          </div>
        )}

        {step.id === 'schedule' && (
          <div className="space-y-6">
            <div>
              <label className="block text-xs font-mono text-text-secondary mb-2 uppercase tracking-wider">
                What time do you wake up?
              </label>
              <input
                id="input-wake-time"
                type="time"
                value={formData.wake_time}
                onChange={(e) => setFormData({ ...formData, wake_time: e.target.value })}
                onKeyDown={handleKeyDown}
                className="input-field text-lg"
              />
              <p className="text-[11px] text-text-muted font-mono mt-2">
                Your morning brief will arrive at this time.
              </p>
            </div>
            <div>
              <label className="block text-xs font-mono text-text-secondary mb-2 uppercase tracking-wider">
                When should the check-in reminder fire?
              </label>
              <input
                id="input-checkin-time"
                type="time"
                value={formData.checkin_time}
                onChange={(e) => setFormData({ ...formData, checkin_time: e.target.value })}
                onKeyDown={handleKeyDown}
                className="input-field text-lg"
              />
              <p className="text-[11px] text-text-muted font-mono mt-2">
                Default: 9 PM. Your CEO will be waiting.
              </p>
            </div>
          </div>
        )}

        {/* Error Message */}
        {onboardingError && (
          <div className="mt-6 p-4 bg-accent-red/10 border border-accent-red/30 rounded-lg flex items-start gap-3 animate-fade-in">
            <AlertCircle size={18} className="text-accent-red flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-accent-red font-medium">Setup Failed</p>
              <p className="text-xs text-text-secondary font-mono mt-1">{onboardingError}</p>
              <button
                onClick={() => { clearOnboardingError(); handleNext(); }}
                className="text-xs text-accent-gold font-mono mt-2 hover:underline"
              >
                Try again →
              </button>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex items-center justify-between mt-10">
          {currentStep > 0 ? (
            <button
              id="onboarding-back"
              onClick={handleBack}
              disabled={isBuilding}
              className="btn-secondary flex items-center gap-2"
            >
              <ArrowLeft size={16} />
              Back
            </button>
          ) : (
            <div />
          )}

          <button
            id="onboarding-next"
            onClick={handleNext}
            disabled={!canProceed() || isBuilding}
            className="btn-primary flex items-center gap-2 min-w-[180px] justify-center"
          >
            {isBuilding ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Building Roadmap...
              </>
            ) : isLastStep ? (
              <>
                Build My Roadmap
                <ArrowRight size={16} />
              </>
            ) : (
              <>
                Continue
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
