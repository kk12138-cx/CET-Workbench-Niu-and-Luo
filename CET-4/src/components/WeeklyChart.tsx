import type { WeeklyDay } from '../state/StudyContext';

interface WeeklyChartProps {
  days: WeeklyDay[];
  total: number;
  compact?: boolean;
}

export function WeeklyChart({ days, total, compact = false }: WeeklyChartProps) {
  const max = Math.max(...days.map((day) => day.minutes), 20);
  const label = days
    .map((day) => `${day.weekday} ${day.minutes} 分钟`)
    .join('，');

  return (
    <div className={`weekly-chart ${compact ? 'weekly-chart--compact' : ''}`}>
      <div
        className="weekly-bars"
        role="img"
        aria-label={`最近七天学习时长：${label}`}
      >
        {days.map((day) => {
          const height =
            day.minutes > 0
              ? Math.max(12, Math.round((day.minutes / max) * 100))
              : 3;
          return (
            <div
              key={day.date}
              className={`weekly-col ${day.isToday ? 'is-today' : ''} ${
                day.minutes === 0 ? 'is-empty' : ''
              }`}
              title={`${day.date} · ${day.minutes} 分钟`}
            >
              <span className="weekly-value">
                {day.minutes > 0 ? day.minutes : ''}
              </span>
              <div className="weekly-bar-track">
                <div
                  className="weekly-bar"
                  style={{ height: `${height}%` }}
                />
              </div>
              <span className="weekly-weekday">{day.weekday}</span>
              <span className="weekly-date">{day.dayNumber}</span>
            </div>
          );
        })}
      </div>
      <div className="weekly-foot">
        <span className="weekly-foot-label">
          <span className="legend-dot legend-dot--today" aria-hidden />
          今天
          <span className="legend-dot legend-dot--past" aria-hidden />
          过去六天
        </span>
        <span className="weekly-foot-total">
          7 天累计 <strong>{total}</strong> 分钟
        </span>
      </div>
    </div>
  );
}
