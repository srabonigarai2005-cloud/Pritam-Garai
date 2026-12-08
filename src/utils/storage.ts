import { ExamItem, StudySession } from '../types/study';
import { addDaysISO, getTodayISO } from './dateUtils';

const KEYS = {
  INITIALIZED: 'studysprint_initialized_v1',
  SESSIONS: 'studysprint_sessions_v1',
  WEEKLY_GOAL: 'studysprint_weekly_goal_v1',
  EXAMS: 'studysprint_exams_v1',
};

export const DEFAULT_WEEKLY_GOAL = 10;

export const COMMON_SUBJECTS = [
  'Maths',
  'Science',
  'Physics',
  'Chemistry',
  'Biology',
  'History',
  'English',
  'Computer Science',
];

export function createSampleSessions(todayISO: string = getTodayISO()): StudySession[] {
  const now = Date.now();
  return [
    {
      id: 'sample-1',
      date: todayISO,
      subject: 'Maths',
      topic: 'Quadratic Equations',
      minutes: 60,
      confidence: 4,
      createdAt: now - 1000 * 60 * 30,
    },
    {
      id: 'sample-2',
      date: addDaysISO(todayISO, -1),
      subject: 'English',
      topic: 'Argumentative Essay',
      minutes: 45,
      confidence: 4,
      createdAt: now - 1000 * 60 * 60 * 24,
    },
    {
      id: 'sample-3',
      date: addDaysISO(todayISO, -2),
      subject: 'History',
      topic: 'Industrial Revolution',
      minutes: 45,
      confidence: 3,
      createdAt: now - 1000 * 60 * 60 * 48,
    },
    {
      id: 'sample-4',
      date: addDaysISO(todayISO, -3),
      subject: 'Science',
      topic: 'Chemical Bonding',
      minutes: 30,
      confidence: 2,
      createdAt: now - 1000 * 60 * 60 * 72,
    },
    {
      id: 'sample-5',
      date: addDaysISO(todayISO, -8),
      subject: 'Maths',
      topic: 'Trigonometry Ratios',
      minutes: 50,
      confidence: 3,
      createdAt: now - 1000 * 60 * 60 * 192,
    },
  ];
}

export function createSampleExams(todayISO: string = getTodayISO()): ExamItem[] {
  return [
    {
      id: 'exam-1',
      subject: 'Science',
      title: 'Term Assessment',
      date: addDaysISO(todayISO, 9),
    },
    {
      id: 'exam-2',
      subject: 'Maths',
      title: 'Algebra & Trig Quiz',
      date: addDaysISO(todayISO, 16),
    },
  ];
}

export interface InitialAppData {
  sessions: StudySession[];
  weeklyGoalHours: number;
  exams: ExamItem[];
}

export function loadAppData(): InitialAppData {
  try {
    const initialized = localStorage.getItem(KEYS.INITIALIZED);
    if (!initialized) {
      const todayISO = getTodayISO();
      const sampleSessions = createSampleSessions(todayISO);
      const sampleExams = createSampleExams(todayISO);
      localStorage.setItem(KEYS.SESSIONS, JSON.stringify(sampleSessions));
      localStorage.setItem(KEYS.WEEKLY_GOAL, String(DEFAULT_WEEKLY_GOAL));
      localStorage.setItem(KEYS.EXAMS, JSON.stringify(sampleExams));
      localStorage.setItem(KEYS.INITIALIZED, 'true');
      return {
        sessions: sampleSessions,
        weeklyGoalHours: DEFAULT_WEEKLY_GOAL,
        exams: sampleExams,
      };
    }

    const rawSessions = localStorage.getItem(KEYS.SESSIONS);
    const parsedSessions = rawSessions ? (JSON.parse(rawSessions) as StudySession[]) : [];
    const sessions = Array.isArray(parsedSessions)
      ? parsedSessions.filter(
          (s) =>
            s &&
            typeof s.id === 'string' &&
            typeof s.date === 'string' &&
            typeof s.subject === 'string' &&
            typeof s.minutes === 'number' &&
            typeof s.confidence === 'number'
        )
      : [];

    const rawGoal = localStorage.getItem(KEYS.WEEKLY_GOAL);
    const parsedGoal = rawGoal ? Number(rawGoal) : DEFAULT_WEEKLY_GOAL;
    const weeklyGoalHours =
      Number.isFinite(parsedGoal) && parsedGoal > 0 ? parsedGoal : DEFAULT_WEEKLY_GOAL;

    const rawExams = localStorage.getItem(KEYS.EXAMS);
    const parsedExams = rawExams ? (JSON.parse(rawExams) as ExamItem[]) : [];
    const exams = Array.isArray(parsedExams) ? parsedExams : [];

    return { sessions, weeklyGoalHours, exams };
  } catch {
    return {
      sessions: createSampleSessions(),
      weeklyGoalHours: DEFAULT_WEEKLY_GOAL,
      exams: createSampleExams(),
    };
  }
}

export function saveSessions(sessions: StudySession[]): void {
  try {
    localStorage.setItem(KEYS.SESSIONS, JSON.stringify(sessions));
    localStorage.setItem(KEYS.INITIALIZED, 'true');
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function saveWeeklyGoal(hours: number): void {
  try {
    localStorage.setItem(KEYS.WEEKLY_GOAL, String(hours));
    localStorage.setItem(KEYS.INITIALIZED, 'true');
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function saveExams(exams: ExamItem[]): void {
  try {
    localStorage.setItem(KEYS.EXAMS, JSON.stringify(exams));
    localStorage.setItem(KEYS.INITIALIZED, 'true');
  } catch {
    // Ignore storage quota errors gracefully
  }
}
