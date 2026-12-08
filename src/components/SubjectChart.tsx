import { useState } from 'react';
import { DailyActivity, SubjectStats } from '../types/study';
import { formatDuration } from '../utils/analytics';

interface SubjectChartProps {
  subjectStats: SubjectStats[];
  dailyActivity: DailyActivity[];
  selectedSubjectFilter: string;
  onSelectSubject: (subject: string) => void;
}

export function SubjectChart({
  subjectStats,
  dailyActivity,
  selectedSubjectFilter,
  onSelectSubject,
}: SubjectChartProps) {
  const [chartTab, setChartTab] = useState<'subject' | 'daily'>('subject');
  const [timeframe, setTimeframe] = useState<'all' | 'week'>('all');

  const sortedSubjects = [...subjectStats]
    .map((item) => ({
      ...item,
      displayMinutes: timeframe === 'week' ? item.weekMinutes : item.totalMinutes,
    }))
    .filter((item) => item.displayMinutes > 0 || timeframe === 'all')
    .sort((a, b) => b.displayMinutes - a.displayMinutes);

  const maxSubjectMinutes = Math.max(
    1,
    ...sortedSubjects.map((s) => s.displayMinutes)
  );

  const maxDailyMinutes = Math.max(1, ...dailyActivity.map((d) => d.minutes));
  const totalChartMinutes = sortedSubjects.reduce((acc, s) => acc + s.displayMinutes, 0);

  return (
    <section
      id="charts"
      aria-label="Study time analytics"
      className="bg-white border border-slate-200 rounded-xl p-5 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {chartTab === 'subject' ? 'Study Time per Subject' : 'Daily Activity (Last 7 Days)'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {chartTab === 'subject'
              ? 'Click any subject bar to filter your session history below.'
              : 'Total minutes logged each day across the rolling 7-day window.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {chartTab === 'subject' && (
            <div
              className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
              role="group"
              aria-label="Chart timeframe"
            >
              <button
                type="button"
                onClick={() => setTimeframe('all')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  timeframe === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All time
              </button>
              <button
                type="button"
                onClick={() => setTimeframe('week')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  timeframe === 'week'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Last 7 days
              </button>
            </div>
          )}

          <div
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            role="group"
            aria-label="Chart view"
          >
            <button
              type="button"
              onClick={() => setChartTab('subject')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                chartTab === 'subject'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              By Subject
            </button>
            <button
              type="button"
              onClick={() => setChartTab('daily')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                chartTab === 'daily'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              7-Day Trend
            </button>
          </div>
        </div>
      </div>

      {chartTab === 'subject' ? (
        sortedSubjects.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-slate-200 rounded-lg">
            <p className="text-sm font-medium text-slate-700">No study time recorded for this range</p>
            <p className="text-xs text-slate-500 mt-1">
              Log a study session to see subject breakdowns and confidence averages.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {sortedSubjects.map((item) => {
              const widthPct = Math.max(4, Math.round((item.displayMinutes / maxSubjectMinutes) * 100));
              const sharePct =
                totalChartMinutes > 0
                  ? Math.round((item.displayMinutes / totalChartMinutes) * 100)
                  : 0;
              const isSelected =
                selectedSubjectFilter.toLowerCase() === item.subject.toLowerCase();

              const barColor =
                item.avgConfidence <= 2.4
                  ? 'bg-amber-500'
                  : item.avgConfidence >= 4
                  ? 'bg-emerald-600'
                  : 'bg-blue-600';

              return (
                <button
                  key={item.subject}
                  type="button"
                  onClick={() =>
                    onSelectSubject(isSelected ? '' : item.subject)
                  }
                  className={`w-full text-left p-2.5 -mx-2.5 rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    isSelected ? 'bg-blue-50/80 ring-1 ring-blue-200' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2 text-sm mb-1.5">
                    <div className="flex items-baseline gap-2 min-w-0">
                      <span className="font-medium text-slate-900 truncate">
                        {item.subject}
                      </span>
                      <span className="text-xs text-slate-500 tabular-nums shrink-0">
                        Conf {item.avgConfidence.toFixed(1)}/5 · {item.sessionCount}{' '}
                        {item.sessionCount === 1 ? 'session' : 'sessions'}
                      </span>
                    </div>
                    <div className="font-mono text-xs font-semibold text-slate-900 tabular-nums shrink-0">
                      {formatDuration(item.displayMinutes)} ({sharePct}%)
                    </div>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${item.displayMinutes === 0 ? 0 : widthPct}%` }}
                    />
                  </div>
                </button>
              );
            })}

            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <span>Bar color by confidence:</span>
              <span>Emerald ≥ 4.0/5</span>
              <span>Blue 2.5–3.9/5</span>
              <span>Amber ≤ 2.4/5</span>
            </div>
          </div>
        )
      ) : (
        <div className="pt-2">
          <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-44 pt-6">
            {dailyActivity.map((day) => {
              const heightPct =
                day.minutes > 0 ? Math.max(10, Math.round((day.minutes / maxDailyMinutes) * 100)) : 0;
              return (
                <div
                  key={day.date}
                  className="flex flex-col items-center justify-end h-full gap-2"
                >
                  <span className="text-[11px] font-mono text-slate-600 tabular-nums h-4">
                    {day.minutes > 0 ? formatDuration(day.minutes) : '—'}
                  </span>
                  <div className="w-full max-w-[44px] flex-1 bg-slate-100 rounded-md flex items-end overflow-hidden">
                    <div
                      className={`w-full rounded-md transition-all duration-300 ${
                        day.label === 'Today' ? 'bg-blue-600' : 'bg-slate-700'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span
                    className={`text-xs ${
                      day.label === 'Today'
                        ? 'font-semibold text-blue-700'
                        : 'text-slate-500'
                    }`}
                  >
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
