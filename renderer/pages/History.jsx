import React, { useEffect, useState } from 'react';
import { CalendarDays, MessageSquare, Trophy, TrendingDown } from 'lucide-react';
import useStore from '../store/useStore';

export default function History() {
  const { user } = useStore();
  const [checkins, setCheckins] = useState([]);
  const [heatmapData, setHeatmapData] = useState({});
  const [bestWeek, setBestWeek] = useState(null);
  const [worstWeek, setWorstWeek] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const allCheckins = await window.api.getAllCheckins();
      setCheckins(allCheckins);

      // Build heatmap data
      const heatmap = {};
      allCheckins.forEach(c => {
        const rate = c.tasks_total > 0 ? c.tasks_done / c.tasks_total : 0;
        heatmap[c.date] = rate;
      });
      setHeatmapData(heatmap);

      // Calculate best and worst weeks
      if (allCheckins.length >= 7) {
        calculateWeekStats(allCheckins);
      }
    } catch (error) {
      console.error('Failed to load history:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateWeekStats = (data) => {
    // Group by ISO week
    const weeks = {};
    data.forEach(c => {
      const date = new Date(c.date);
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - date.getDay());
      const weekKey = weekStart.toISOString().split('T')[0];

      if (!weeks[weekKey]) {
        weeks[weekKey] = { done: 0, total: 0, startDate: weekKey };
      }
      weeks[weekKey].done += c.tasks_done;
      weeks[weekKey].total += c.tasks_total;
    });

    const weekEntries = Object.values(weeks).filter(w => w.total > 0);
    if (weekEntries.length === 0) return;

    weekEntries.sort((a, b) => {
      const rateA = a.done / a.total;
      const rateB = b.done / b.total;
      return rateB - rateA;
    });

    setBestWeek(weekEntries[0]);
    setWorstWeek(weekEntries[weekEntries.length - 1]);
  };

  // Generate heatmap grid (last 16 weeks = ~112 days)
  const generateHeatmapGrid = () => {
    const weeks = [];
    const today = new Date();
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - 111); // 16 weeks back
    startDate.setDate(startDate.getDate() - startDate.getDay()); // Align to Sunday

    let currentDate = new Date(startDate);
    let currentWeek = [];

    while (currentDate <= today) {
      const dateStr = currentDate.toISOString().split('T')[0];
      const rate = heatmapData[dateStr];
      let level = 0;
      if (rate !== undefined) {
        if (rate >= 0.9) level = 4;
        else if (rate >= 0.65) level = 3;
        else if (rate >= 0.4) level = 2;
        else if (rate > 0) level = 1;
      }

      currentWeek.push({
        date: dateStr,
        level,
        rate: rate !== undefined ? Math.round(rate * 100) : null,
      });

      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [];
      }

      currentDate.setDate(currentDate.getDate() + 1);
    }

    if (currentWeek.length > 0) {
      weeks.push(currentWeek);
    }

    return weeks;
  };

  const heatmapGrid = generateHeatmapGrid();
  const dayLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto">
        <div className="animate-fade-in">
          <h2 className="font-display text-2xl text-text-primary mb-2">History</h2>
          <div className="space-y-4 mt-8">
            {[1, 2, 3].map(i => (
              <div key={i} className="skeleton h-20 w-full" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="animate-fade-in">
        <h2 className="font-display text-2xl text-text-primary mb-1">History</h2>
        <p className="text-sm font-mono text-text-secondary mb-8">
          Your track record. Unfiltered. Undeniable.
        </p>
      </div>

      {/* Heatmap */}
      <div className="glass-card p-6 mb-8 animate-fade-in-up" style={{ opacity: 0 }}>
        <div className="flex items-center gap-2 mb-5">
          <CalendarDays size={16} className="text-accent-gold" />
          <h3 className="text-sm font-semibold text-text-primary">Activity Heatmap</h3>
          <span className="text-xs font-mono text-text-muted ml-auto">Last 16 weeks</span>
        </div>

        <div className="flex gap-1">
          {/* Day labels */}
          <div className="flex flex-col gap-1 mr-2 pt-0">
            {dayLabels.map((label, i) => (
              <div key={i} className="h-[14px] flex items-center">
                <span className="text-[10px] font-mono text-text-muted w-3">{i % 2 === 1 ? label : ''}</span>
              </div>
            ))}
          </div>

          {/* Heatmap cells */}
          {heatmapGrid.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-1">
              {week.map((day) => (
                <div
                  key={day.date}
                  className={`heatmap-cell heatmap-${day.level}`}
                  title={`${day.date}: ${day.rate !== null ? `${day.rate}%` : 'No data'}`}
                />
              ))}
            </div>
          ))}
        </div>

        {/* Legend */}
        <div className="flex items-center gap-2 mt-4 justify-end">
          <span className="text-[10px] font-mono text-text-muted">Less</span>
          {[0, 1, 2, 3, 4].map(level => (
            <div key={level} className={`heatmap-cell heatmap-${level}`} style={{ width: 12, height: 12 }} />
          ))}
          <span className="text-[10px] font-mono text-text-muted">More</span>
        </div>
      </div>

      {/* Best/Worst Week Cards */}
      {(bestWeek || worstWeek) && (
        <div className="grid grid-cols-2 gap-4 mb-8">
          {bestWeek && (
            <div className="glass-card p-5 animate-fade-in-up" style={{ opacity: 0, animationDelay: '0.1s' }}>
              <div className="flex items-center gap-2 mb-3">
                <Trophy size={16} className="text-accent-green" />
                <span className="text-xs font-mono text-accent-green uppercase tracking-wider">Best Week</span>
              </div>
              <p className="font-display text-xl text-text-primary mb-1">
                {bestWeek.total > 0 ? Math.round((bestWeek.done / bestWeek.total) * 100) : 0}%
              </p>
              <p className="text-[11px] font-mono text-text-muted">
                {bestWeek.done}/{bestWeek.total} tasks • Week of {new Date(bestWeek.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </p>
            </div>
          )}

          {worstWeek && (
            <div className="glass-card p-5 animate-fade-in-up" style={{ opacity: 0, animationDelay: '0.15s' }}>
              <div className="flex items-center gap-2 mb-3">
                <TrendingDown size={16} className="text-accent-red" />
                <span className="text-xs font-mono text-accent-red uppercase tracking-wider">Worst Week</span>
              </div>
              <p className="font-display text-xl text-text-primary mb-1">
                {worstWeek.total > 0 ? Math.round((worstWeek.done / worstWeek.total) * 100) : 0}%
              </p>
              <p className="text-[11px] font-mono text-text-muted">
                {worstWeek.done}/{worstWeek.total} tasks • Week of {new Date(worstWeek.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Past CEO Messages */}
      <div className="animate-fade-in-up" style={{ opacity: 0, animationDelay: '0.2s' }}>
        <div className="flex items-center gap-2 mb-4">
          <MessageSquare size={16} className="text-accent-gold" />
          <h3 className="text-sm font-semibold text-text-primary">Past CEO Messages</h3>
        </div>

        {checkins.length > 0 ? (
          <div className="space-y-3">
            {checkins.slice(0, 20).map((checkin) => (
              <div key={checkin.id} className="glass-card p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono text-text-muted">
                    {new Date(checkin.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                  </span>
                  <span className={`text-xs font-mono px-2 py-0.5 rounded-full ${
                    checkin.tasks_total > 0 && checkin.tasks_done / checkin.tasks_total >= 0.5
                      ? 'bg-accent-green/10 text-accent-green'
                      : 'bg-accent-red/10 text-accent-red'
                  }`}>
                    {checkin.tasks_done}/{checkin.tasks_total} done
                  </span>
                </div>
                {checkin.ceo_response && (
                  <p className="text-sm font-mono text-text-secondary leading-relaxed italic">
                    "{checkin.ceo_response}"
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="glass-card p-8 text-center">
            <p className="text-text-secondary font-mono text-sm">
              No check-ins yet. Complete your first day to see history.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
