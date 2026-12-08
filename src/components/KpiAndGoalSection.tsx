import React, { useState } from 'react';
import { Pencil, Check, X } from 'lucide-react';
import { SubjectStats } from '../types/study';
import { formatHoursNumber } from '../utils/analytics';
import { formatReadableDate, getLast7DaysRange, getTodayISO } from '../utils/dateUtils';

interface KpiAndGoalSectionProps {
  weeklyMinutes: number;
  weeklySessionCount: number;
  weeklyGoalHours: number;
  onUpdateGoal: (newGoalHours: number) => void;
  weakestSubject: SubjectStats | null;
  studyStreak: number;
  onReviseWeakest: (subject: string) => void;
}

export function KpiAndGoalSection({
  weeklyMinutes,
  weeklySessionCount,
  weeklyGoalHours,
  onUpdateGoal,
  weakestSubject,
  studyStreak,
  onReviseWeakest,
}: KpiAndGoalSectionProps) {
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState(String(weeklyGoalHours));
  const [goalError, setGoalError] = useState('');

  const todayISO = getTodayISO();
  const { start, end } = getLast7DaysRange(todayISO);
  const weeklyHours = weeklyMinutes / 60;
  const progressPct = weeklyGoalHours > 0 ? Math.min(100, (weeklyHours / weeklyGoalHours) * 100) : 0;
  const rawPct = weeklyGoalHours > 0 ? Math.round((weeklyHours / weeklyGoalHours) * 100) : 0;
  const remainingHours = Math.max(0, weeklyGoalHours - weeklyHours);

  const handleOpenEdit = () => {
    setGoalInput(String(weeklyGoalHours));
    setGoalError('');
    setIsEditingGoal(true);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(goalInput);
    if (!goalInput.trim() || !Number.isFinite(parsed) || parsed <= 0 || parsed > 168) {
      setGoalError('Enter a valid weekly goal between 0.5 and 168 hours.');
      return;
    }
    onUpdateGoal(Math.round(parsed * 10) / 10);
    setIsEditingGoal(false);
    setGoalError('');
  };

  return (
    <section
      id="overview"
      aria-label="Weekly summary and study goal"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        {/* Metric 1: Last 7 Days Hours */}
        <div className="p-5 space-y-1.5">
          <div className="text-xs font-medium text-slate-500">Studied in last 7 days</div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums tracking-tight">
            {formatHoursNumber(weeklyHours)} hrs
          </div>
          <div className="text-xs text-slate-500 tabular-nums">
            {weeklySessionCount} {weeklySessionCount === 1 ? 'session' : 'sessions'} ·{' '}
            {formatReadableDate(start, todayISO)} – {formatReadableDate(end, todayISO)}
          </div>
        </div>

        {/* Metric 2: Weekly Goal */}
        <div className="p-5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Weekly target</span>
            {!isEditingGoal && (
              <button
                type="button"
                onClick={handleOpenEdit}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
              >
                <Pencil className="w-3 h-3" aria-hidden="true" />
                <span>Edit</span>
              </button>
            )}
          </div>

          {!isEditingGoal ? (
            <>
              <div className="text-2xl font-bold text-slate-900 tabular-nums tracking-tight">
                {formatHoursNumber(weeklyGoalHours)} hrs
              </div>
              <div className="text-xs text-slate-500 tabular-nums">
                {remainingHours > 0
                  ? `${formatHoursNumber(remainingHours)} hrs remaining`
                  : 'Target achieved'}
              </div>
            </>
          ) : (
            <form onSubmit={handleSaveGoal} className="space-y-2 pt-0.5">
              <div className="flex items-center gap-1.5">
                <label htmlFor="weekly-goal-input" className="sr-only">
                  Weekly study goal in hours
                </label>
                <input
                  id="weekly-goal-input"
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="168"
                  value={goalInput}
                  onChange={(e) => {
                    setGoalInput(e.target.value);
                    if (goalError) setGoalError('');
                  }}
                  className="w-24 px-2.5 py-1.5 text-sm font-mono tabular-nums bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  autoFocus
                />
                <span className="text-xs text-slate-500">hrs/wk</span>
                <button
                  type="submit"
                  aria-label="Save weekly goal"
                  className="p-1.5 text-white bg-blue-600 rounded-md hover:bg-blue-700 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditingGoal(false);
                    setGoalError('');
                  }}
                  aria-label="Cancel editing weekly goal"
                  className="p-1.5 text-slate-600 bg-slate-100 rounded-md hover:bg-slate-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {goalError && <p className="text-xs text-red-600">{goalError}</p>}
            </form>
          )}
        </div>

        {/* Metric 3: Weakest Subject */}
        <div className="p-5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Weakest subject</span>
            {weakestSubject && (
              <button
                type="button"
                onClick={() => onReviseWeakest(weakestSubject.subject)}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
              >
                Revise
              </button>
            )}
          </div>

          {weakestSubject ? (
            <>
              <div
                className="text-2xl font-bold text-slate-900 truncate"
                title={weakestSubject.subject}
              >
                {weakestSubject.subject}
              </div>
              <div className="text-xs text-slate-500 tabular-nums">
                Avg confidence {weakestSubject.avgConfidence.toFixed(1)}/5 · Min{' '}
                {weakestSubject.minConfidence}/5
              </div>
            </>
          ) : (
            <>
              <div className="text-2xl font-bold text-slate-400">—</div>
              <div className="text-xs text-slate-500">Log a session to analyze</div>
            </>
          )}
        </div>

        {/* Metric 4: Study Streak */}
        <div className="p-5 space-y-1.5">
          <div className="text-xs font-medium text-slate-500">Current streak</div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums tracking-tight">
            {studyStreak} {studyStreak === 1 ? 'day' : 'days'}
          </div>
          <div className="text-xs text-slate-500">
            {studyStreak > 0 ? 'Consecutive days studied' : 'Log today to start a streak'}
          </div>
        </div>
      </div>

      {/* Weekly Progress Bar Strip */}
      <div className="px-5 py-4 bg-slate-50/70 border-t border-slate-200 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-slate-700">
            Weekly Goal Progress (Last 7 days including today)
          </span>
          <span className="font-mono font-medium text-slate-900 tabular-nums">
            {formatHoursNumber(weeklyHours)} / {formatHoursNumber(weeklyGoalHours)} hrs ({rawPct}%)
          </span>
        </div>
        <div
          className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden"
          role="progressbar"
          aria-valuenow={Math.min(100, rawPct)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Weekly study hours goal progress"
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              rawPct >= 100 ? 'bg-emerald-600' : 'bg-blue-600'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </section>
  );
}
