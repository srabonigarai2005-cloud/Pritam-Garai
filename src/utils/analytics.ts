import {
  DailyActivity,
  SmartAlert,
  StudySession,
  SubjectStats,
} from '../types/study';
import {
  addDaysISO,
  diffDaysISO,
  formatShortWeekday,
  getLast7DaysRange,
  getTodayISO,
} from './dateUtils';

export function formatHoursNumber(hours: number): string {
  const rounded = Math.round(hours * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1);
}

export function formatDuration(minutes: number): string {
  const clean = Math.max(0, Math.round(minutes));
  if (clean < 60) {
    return `${clean}m`;
  }
  const hrs = Math.floor(clean / 60);
  const mins = clean % 60;
  return mins === 0 ? `${hrs}h` : `${hrs}h ${mins}m`;
}

export function formatHoursShortfall(hoursDiff: number): string {
  if (hoursDiff < 1) {
    const mins = Math.max(1, Math.round(hoursDiff * 60));
    return `${mins} ${mins === 1 ? 'minute' : 'minutes'}`;
  }
  const rounded = Math.round(hoursDiff * 10) / 10;
  const label = Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1);
  return `${label} ${rounded === 1 ? 'hour' : 'hours'}`;
}

export function getWeeklySessions(
  sessions: StudySession[],
  todayISO: string = getTodayISO()
): StudySession[] {
  const { start, end } = getLast7DaysRange(todayISO);
  return sessions.filter((s) => s.date >= start && s.date <= end);
}

export function computeWeeklyMinutes(
  sessions: StudySession[],
  todayISO: string = getTodayISO()
): number {
  return getWeeklySessions(sessions, todayISO).reduce((sum, s) => sum + s.minutes, 0);
}

export function computeSubjectStats(
  sessions: StudySession[],
  todayISO: string = getTodayISO()
): SubjectStats[] {
  const { start, end } = getLast7DaysRange(todayISO);
  const map = new Map<
    string,
    {
      displaySubject: string;
      totalMinutes: number;
      weekMinutes: number;
      sessionCount: number;
      confidenceSum: number;
      minConfidence: number;
      lastStudiedDate: string;
    }
  >();

  for (const session of sessions) {
    const key = session.subject.trim().toLowerCase();
    const existing = map.get(key);
    const inWeek = session.date >= start && session.date <= end;

    if (!existing) {
      map.set(key, {
        displaySubject: session.subject.trim(),
        totalMinutes: session.minutes,
        weekMinutes: inWeek ? session.minutes : 0,
        sessionCount: 1,
        confidenceSum: session.confidence,
        minConfidence: session.confidence,
        lastStudiedDate: session.date,
      });
    } else {
      existing.totalMinutes += session.minutes;
      if (inWeek) existing.weekMinutes += session.minutes;
      existing.sessionCount += 1;
      existing.confidenceSum += session.confidence;
      existing.minConfidence = Math.min(existing.minConfidence, session.confidence);
      if (session.date > existing.lastStudiedDate) {
        existing.lastStudiedDate = session.date;
        existing.displaySubject = session.subject.trim();
      }
    }
  }

  return Array.from(map.values())
    .map((item) => ({
      subject: item.displaySubject,
      totalMinutes: item.totalMinutes,
      weekMinutes: item.weekMinutes,
      sessionCount: item.sessionCount,
      avgConfidence: item.confidenceSum / item.sessionCount,
      minConfidence: item.minConfidence,
      lastStudiedDate: item.lastStudiedDate,
      daysSinceLastStudy: Math.max(0, diffDaysISO(item.lastStudiedDate, todayISO)),
    }))
    .sort((a, b) => b.totalMinutes - a.totalMinutes);
}

export function getWeakestSubject(subjectStats: SubjectStats[]): SubjectStats | null {
  if (subjectStats.length === 0) return null;

  return [...subjectStats].sort((a, b) => {
    // Primary: lowest average confidence
    if (Math.abs(a.avgConfidence - b.avgConfidence) > 0.001) {
      return a.avgConfidence - b.avgConfidence;
    }
    // Secondary: lowest single recorded confidence
    if (a.minConfidence !== b.minConfidence) {
      return a.minConfidence - b.minConfidence;
    }
    // Tertiary: longest without study
    return b.daysSinceLastStudy - a.daysSinceLastStudy;
  })[0];
}

export function computeDailyActivity(
  sessions: StudySession[],
  todayISO: string = getTodayISO()
): DailyActivity[] {
  const days: DailyActivity[] = [];
  for (let offset = -6; offset <= 0; offset++) {
    const date = addDaysISO(todayISO, offset);
    const minutes = sessions
      .filter((s) => s.date === date)
      .reduce((sum, s) => sum + s.minutes, 0);
    days.push({
      date,
      label: offset === 0 ? 'Today' : formatShortWeekday(date),
      minutes,
    });
  }
  return days;
}

export function computeStudyStreak(
  sessions: StudySession[],
  todayISO: string = getTodayISO()
): number {
  if (sessions.length === 0) return 0;
  const studiedDates = new Set(sessions.map((s) => s.date));

  let cursor = todayISO;
  if (!studiedDates.has(cursor)) {
    const yesterday = addDaysISO(todayISO, -1);
    if (!studiedDates.has(yesterday)) {
      return 0;
    }
    cursor = yesterday;
  }

  let streak = 0;
  while (studiedDates.has(cursor)) {
    streak += 1;
    cursor = addDaysISO(cursor, -1);
  }
  return streak;
}

export function generateSmartAlerts(
  sessions: StudySession[],
  subjectStats: SubjectStats[],
  weeklyGoalHours: number,
  todayISO: string = getTodayISO()
): SmartAlert[] {
  const alerts: SmartAlert[] = [];

  // 1. Date-based inactivity alerts (subjects not studied for >= 3 days)
  const overdueSubjects = subjectStats
    .filter((s) => s.daysSinceLastStudy >= 3)
    .sort((a, b) => b.daysSinceLastStudy - a.daysSinceLastStudy);

  if (overdueSubjects.length > 0) {
    for (const item of overdueSubjects.slice(0, 2)) {
      alerts.push({
        id: `overdue-${item.subject.toLowerCase()}`,
        type: 'revision',
        severity: 'warning',
        subject: item.subject,
        title: `You haven’t studied ${item.subject} for ${item.daysSinceLastStudy} days. Time to revise it!`,
        description: `Last logged session was ${item.daysSinceLastStudy} days ago (${item.lastStudiedDate}).`,
      });
    }
  } else if (subjectStats.length > 0) {
    alerts.push({
      id: 'consistency-good',
      type: 'revision',
      severity: 'success',
      title: 'All tracked subjects studied within the last 2 days.',
      description: 'Your revision cadence is balanced across every active subject.',
    });
  }

  // 2. Weekly target shortfall or goal-met alert (using last 7 days including today)
  const weekMinutes = computeWeeklyMinutes(sessions, todayISO);
  const weekHours = weekMinutes / 60;
  const shortfall = weeklyGoalHours - weekHours;

  if (shortfall > 0.05) {
    const shortfallText = formatHoursShortfall(shortfall);
    alerts.push({
      id: 'weekly-shortfall',
      type: 'goal-shortfall',
      severity: 'info',
      title: `You’re ${shortfallText} short of this week’s target.`,
      description: `${formatHoursNumber(weekHours)} of ${formatHoursNumber(weeklyGoalHours)} hrs logged in the last 7 days.`,
    });
  } else {
    const surplus = weekHours - weeklyGoalHours;
    alerts.push({
      id: 'weekly-met',
      type: 'goal-met',
      severity: 'success',
      title: `Weekly target reached with ${formatHoursNumber(weekHours)} hours studied.`,
      description:
        surplus >= 0.1
          ? `You are ${formatHoursShortfall(surplus)} ahead of your ${formatHoursNumber(weeklyGoalHours)}-hour goal.`
          : `You hit your exact ${formatHoursNumber(weeklyGoalHours)}-hour weekly goal.`,
    });
  }

  // 3. Weakest subject confidence alert (when confidence <= 3)
  const weakest = getWeakestSubject(subjectStats);
  if (weakest && weakest.avgConfidence <= 3) {
    const alreadyOverdue = overdueSubjects
      .slice(0, 2)
      .some((o) => o.subject.toLowerCase() === weakest.subject.toLowerCase());
    if (!alreadyOverdue || alerts.length < 3) {
      alerts.push({
        id: `confidence-${weakest.subject.toLowerCase()}`,
        type: 'confidence',
        severity: weakest.avgConfidence <= 2 ? 'warning' : 'info',
        subject: weakest.subject,
        title: `${weakest.subject} has your lowest confidence (${weakest.avgConfidence.toFixed(1)}/5).`,
        description: 'Focus your next sprint on practice problems or active recall for this subject.',
      });
    }
  }

  return alerts;
}
