export interface StudySession {
  id: string;
  date: string; // YYYY-MM-DD in local time
  subject: string;
  topic?: string;
  minutes: number;
  confidence: number; // 1 to 5
  createdAt: number;
}

export interface ExamItem {
  id: string;
  subject: string;
  title: string;
  date: string; // YYYY-MM-DD
}

export interface SubjectStats {
  subject: string;
  totalMinutes: number;
  weekMinutes: number;
  sessionCount: number;
  avgConfidence: number;
  minConfidence: number;
  lastStudiedDate: string;
  daysSinceLastStudy: number;
}

export interface DailyActivity {
  date: string;
  label: string;
  minutes: number;
}

export interface SmartAlert {
  id: string;
  type: 'revision' | 'goal-shortfall' | 'goal-met' | 'confidence';
  severity: 'warning' | 'info' | 'success';
  title: string;
  description: string;
  subject?: string;
}

export type HistorySortOrder = 'newest' | 'oldest' | 'longest' | 'lowest-confidence';

export interface HistoryFilters {
  search: string;
  subject: string;
  dateFrom: string;
  dateTo: string;
  quickRange: 'all' | '7d' | '30d' | 'custom';
}
