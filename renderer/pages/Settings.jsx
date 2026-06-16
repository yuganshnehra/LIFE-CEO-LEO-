import React, { useState } from 'react';
import { Save, AlertTriangle, Download, Trash2, Clock, Volume2, Heart, Calendar } from 'lucide-react';
import useStore from '../store/useStore';

const TONE_OPTIONS = [
  { value: 'gentle', emoji: '🤝', name: 'Mentor' },
  { value: 'balanced', emoji: '⚖️', name: 'Balanced' },
  { value: 'brutal', emoji: '🔥', name: 'Brutal' },
];

export default function Settings() {
  const { user, updateSettings, resetAllData } = useStore();
  const [settings, setSettings] = useState({
    ceo_tone: user?.ceo_tone || 'balanced',
    wake_time: user?.wake_time || '07:00',
    checkin_time: user?.checkin_time || '21:00',
    personal_why: user?.personal_why || '',
    goal_deadline: user?.goal_deadline || '',
  });
  const [saved, setSaved] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [exporting, setExporting] = useState(false);

  const handleSave = async () => {
    await updateSettings(settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const data = await window.api.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `life-ceo-export-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setExporting(false);
    }
  };

  const handleReset = async () => {
    await resetAllData();
    setShowResetConfirm(false);
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="animate-fade-in mb-8">
        <h2 className="font-display text-2xl text-text-primary mb-1">Settings</h2>
        <p className="text-sm font-mono text-text-secondary">
          Configure your accountability system
        </p>
      </div>

      {/* CEO Tone */}
      <div className="glass-card p-6 mb-6 animate-fade-in-up" style={{ opacity: 0 }}>
        <div className="flex items-center gap-2 mb-4">
          <Volume2 size={16} className="text-accent-gold" />
          <h3 className="text-sm font-semibold text-text-primary">CEO Tone</h3>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {TONE_OPTIONS.map((option) => (
            <button
              key={option.value}
              id={`settings-tone-${option.value}`}
              onClick={() => setSettings({ ...settings, ceo_tone: option.value })}
              className={`tone-card py-4 ${settings.ceo_tone === option.value ? 'selected' : ''}`}
            >
              <span className="text-2xl mb-2 block">{option.emoji}</span>
              <span className={`text-sm font-medium ${
                settings.ceo_tone === option.value ? 'text-accent-gold' : 'text-text-primary'
              }`}>
                {option.name}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Schedule */}
      <div className="glass-card p-6 mb-6 animate-fade-in-up" style={{ opacity: 0, animationDelay: '0.1s' }}>
        <div className="flex items-center gap-2 mb-4">
          <Clock size={16} className="text-accent-gold" />
          <h3 className="text-sm font-semibold text-text-primary">Schedule</h3>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-mono text-text-secondary mb-2 uppercase tracking-wider">
              Wake-up Time
            </label>
            <input
              id="settings-wake-time"
              type="time"
              value={settings.wake_time}
              onChange={(e) => setSettings({ ...settings, wake_time: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-mono text-text-secondary mb-2 uppercase tracking-wider">
              Check-in Reminder
            </label>
            <input
              id="settings-checkin-time"
              type="time"
              value={settings.checkin_time}
              onChange={(e) => setSettings({ ...settings, checkin_time: e.target.value })}
              className="input-field"
            />
          </div>
        </div>
      </div>

      {/* Personal Why */}
      <div className="glass-card p-6 mb-6 animate-fade-in-up" style={{ opacity: 0, animationDelay: '0.15s' }}>
        <div className="flex items-center gap-2 mb-4">
          <Heart size={16} className="text-accent-gold" />
          <h3 className="text-sm font-semibold text-text-primary">Personal Why</h3>
        </div>

        <textarea
          id="settings-why"
          value={settings.personal_why}
          onChange={(e) => setSettings({ ...settings, personal_why: e.target.value })}
          className="input-field"
          rows={3}
          placeholder="Why does your goal matter?"
        />
      </div>

      {/* Goal Deadline */}
      <div className="glass-card p-6 mb-6 animate-fade-in-up" style={{ opacity: 0, animationDelay: '0.2s' }}>
        <div className="flex items-center gap-2 mb-4">
          <Calendar size={16} className="text-accent-gold" />
          <h3 className="text-sm font-semibold text-text-primary">Goal Deadline</h3>
        </div>

        <input
          id="settings-deadline"
          type="date"
          value={settings.goal_deadline}
          onChange={(e) => setSettings({ ...settings, goal_deadline: e.target.value })}
          className="input-field"
        />
      </div>

      {/* Save Button */}
      <div className="mb-8 animate-fade-in-up" style={{ opacity: 0, animationDelay: '0.25s' }}>
        <button
          id="save-settings"
          onClick={handleSave}
          className="btn-primary flex items-center gap-2"
        >
          <Save size={16} />
          {saved ? 'Saved ✓' : 'Save Changes'}
        </button>
      </div>

      {/* Data Management */}
      <div className="glass-card p-6 mb-6 animate-fade-in-up" style={{ opacity: 0, animationDelay: '0.3s' }}>
        <h3 className="text-sm font-semibold text-text-primary mb-4">Data Management</h3>

        <div className="space-y-3">
          <button
            id="export-data"
            onClick={handleExport}
            disabled={exporting}
            className="btn-secondary flex items-center gap-2 w-full justify-center"
          >
            <Download size={16} />
            {exporting ? 'Exporting...' : 'Export All Data (JSON)'}
          </button>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="border border-accent-red/30 rounded-xl p-6 animate-fade-in-up" style={{ opacity: 0, animationDelay: '0.35s' }}>
        <div className="flex items-center gap-2 mb-4">
          <AlertTriangle size={16} className="text-accent-red" />
          <h3 className="text-sm font-semibold text-accent-red">Danger Zone</h3>
        </div>

        <p className="text-xs font-mono text-text-secondary mb-4">
          This will permanently delete all your data: goals, milestones, tasks, check-ins, and memory log.
          There is no undo.
        </p>

        {!showResetConfirm ? (
          <button
            id="reset-data-start"
            onClick={() => setShowResetConfirm(true)}
            className="btn-danger flex items-center gap-2"
          >
            <Trash2 size={16} />
            Reset All Data
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <button
              id="reset-data-confirm"
              onClick={handleReset}
              className="btn-danger flex items-center gap-2"
            >
              <Trash2 size={16} />
              Yes, Delete Everything
            </button>
            <button
              onClick={() => setShowResetConfirm(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
