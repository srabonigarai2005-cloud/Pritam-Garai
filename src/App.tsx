import { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import { ExamCountdown } from './components/ExamCountdown';
import { FocusTimer } from './components/FocusTimer';
import { Header } from './components/Header';
import { KpiAndGoalSection } from './components/KpiAndGoalSection';
import { SessionForm } from './components/SessionForm';
import { SessionHistory } from './components/SessionHistory';
import { SmartAlertsBanner } from './components/SmartAlertsBanner';
import { SubjectChart } from './components/SubjectChart';
import {
  ExamItem,
  HistoryFilters,
  HistorySortOrder,
  StudySession,
} from './types/study';
import {
  computeDailyActivity,
  computeStudyStreak,
  computeSubjectStats,
  computeWeeklyMinutes,
  generateSmartAlerts,
  getWeakestSubject,
  getWeeklySessions,
} from './utils/analytics';
import { getTodayISO } from './utils/dateUtils';
import {
  createSampleExams,
  createSampleSessions,
  DEFAULT_WEEKLY_GOAL,
  loadAppData,
  saveExams,
  saveSessions,
  saveWeeklyGoal,
} from './utils/storage';

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const initialData = useMemo(() => loadAppData(), []);

  const [sessions, setSessions] = useState<StudySession[]>(initialData.sessions);
  const [weeklyGoalHours, setWeeklyGoalHours] = useState<number>(initialData.weeklyGoalHours);
  const [exams, setExams] = useState<ExamItem[]>(initialData.exams);

  const [editingSession, setEditingSession] = useState<StudySession | null>(null);
  const [prefillSubject, setPrefillSubject] = useState<string | null>(null);
  const [prefillMinutes, setPrefillMinutes] = useState<number | null>(null);

  const [filters, setFilters] = useState<HistoryFilters>({
    search: '',
    subject: '',
    dateFrom: '',
    dateTo: '',
    quickRange: 'all',
  });
  const [sortOrder, setSortOrder] = useState<HistorySortOrder>('newest');

  const [deletedUndo, setDeletedUndo] = useState<StudySession | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const formRef = useRef<HTMLDivElement | null>(null);
  const subjectInputRef = useRef<HTMLInputElement | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  // Persist to localStorage whenever state updates
  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    saveWeeklyGoal(weeklyGoalHours);
  }, [weeklyGoalHours]);

  useEffect(() => {
    saveExams(exams);
  }, [exams]);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) {
        window.clearTimeout(undoTimerRef.current);
      }
    };
  }, []);

  const todayISO = getTodayISO();

  const weeklySessions = useMemo(
    () => getWeeklySessions(sessions, todayISO),
    [sessions, todayISO]
  );

  const weeklyMinutes = useMemo(
    () => computeWeeklyMinutes(sessions, todayISO),
    [sessions, todayISO]
  );

  const subjectStats = useMemo(
    () => computeSubjectStats(sessions, todayISO),
    [sessions, todayISO]
  );

  const weakestSubject = useMemo(
    () => getWeakestSubject(subjectStats),
    [subjectStats]
  );

  const dailyActivity = useMemo(
    () => computeDailyActivity(sessions, todayISO),
    [sessions, todayISO]
  );

  const studyStreak = useMemo(
    () => computeStudyStreak(sessions, todayISO),
    [sessions, todayISO]
  );

  const alerts = useMemo(
    () => generateSmartAlerts(sessions, subjectStats, weeklyGoalHours, todayISO),
    [sessions, subjectStats, weeklyGoalHours, todayISO]
  );

  const existingSubjects = useMemo(
    () => subjectStats.map((s) => s.subject),
    [subjectStats]
  );

  const scrollToForm = (focusSubject = false) => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (focusSubject) {
      window.setTimeout(() => {
        subjectInputRef.current?.focus();
      }, 220);
    }
  };

  const handleSaveSession = (
    data: Omit<StudySession, 'id' | 'createdAt'>,
    editingId?: string
  ) => {
    if (editingId) {
      setSessions((prev) =>
        prev.map((item) =>
          item.id === editingId
            ? {
                ...item,
                ...data,
              }
            : item
        )
      );
      setEditingSession(null);
    } else {
      const created: StudySession = {
        ...data,
        id: generateId('session'),
        createdAt: Date.now(),
      };
      setSessions((prev) => [created, ...prev]);
    }
    setPrefillSubject(null);
    setPrefillMinutes(null);
  };

  const handleEditSession = (session: StudySession) => {
    setEditingSession(session);
    setPrefillSubject(null);
    setPrefillMinutes(null);
    scrollToForm(false);
  };

  const handleDeleteSession = (id: string) => {
    const target = sessions.find((s) => s.id === id);
    if (!target) return;

    setSessions((prev) => prev.filter((s) => s.id !== id));
    if (editingSession?.id === id) {
      setEditingSession(null);
    }

    setDeletedUndo(target);
    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
    }
    undoTimerRef.current = window.setTimeout(() => {
      setDeletedUndo(null);
    }, 6000);
  };

  const handleUndoDelete = () => {
    if (!deletedUndo) return;
    setSessions((prev) => [deletedUndo, ...prev]);
    setDeletedUndo(null);
    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
    }
  };

  const handlePrefillSubject = (subject: string) => {
    setEditingSession(null);
    setPrefillSubject(subject);
    scrollToForm(false);
  };

  const handleUseTimerMinutes = (minutes: number) => {
    setEditingSession(null);
    setPrefillMinutes(minutes);
    scrollToForm(true);
  };

  const handleAddExam = (exam: Omit<ExamItem, 'id'>) => {
    setExams((prev) => [...prev, { ...exam, id: generateId('exam') }]);
  };

  const handleDeleteExam = (id: string) => {
    setExams((prev) => prev.filter((e) => e.id !== id));
  };

  const handleResetSampleData = () => {
    const today = getTodayISO();
    setSessions(createSampleSessions(today));
    setExams(createSampleExams(today));
    setWeeklyGoalHours(DEFAULT_WEEKLY_GOAL);
    setEditingSession(null);
    setConfirmClearAll(false);
    setFilters({
      search: '',
      subject: '',
      dateFrom: '',
      dateTo: '',
      quickRange: 'all',
    });
  };

  const handleClearAllSessions = () => {
    if (!confirmClearAll) {
      setConfirmClearAll(true);
      return;
    }
    setSessions([]);
    setEditingSession(null);
    setConfirmClearAll(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header onQuickLogClick={() => scrollToForm(true)} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Page Heading */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              Smart Study Planner
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Log daily study sessions, monitor your rolling 7-day target, and spot subjects that
              need revision.
            </p>
          </div>
        </div>

        {/* KPI & Weekly Goal Progress */}
        <KpiAndGoalSection
          weeklyMinutes={weeklyMinutes}
          weeklySessionCount={weeklySessions.length}
          weeklyGoalHours={weeklyGoalHours}
          onUpdateGoal={setWeeklyGoalHours}
          weakestSubject={weakestSubject}
          studyStreak={studyStreak}
          onReviseWeakest={handlePrefillSubject}
        />

        {/* Reactive Smart Alerts */}
        <SmartAlertsBanner alerts={alerts} onReviseSubject={handlePrefillSubject} />

        {/* Main 2-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Log Form + Focus Timer + Exam Countdown */}
          <div className="lg:col-span-5 space-y-6">
            <SessionForm
              editingSession={editingSession}
              prefillSubject={prefillSubject}
              prefillMinutes={prefillMinutes}
              existingSubjects={existingSubjects}
              onSaveSession={handleSaveSession}
              onCancelEdit={() => setEditingSession(null)}
              formRef={formRef}
              subjectInputRef={subjectInputRef}
            />

            <div id="tools" className="space-y-6">
              <FocusTimer onUseElapsedMinutes={handleUseTimerMinutes} />
              <ExamCountdown
                exams={exams}
                onAddExam={handleAddExam}
                onDeleteExam={handleDeleteExam}
              />
            </div>
          </div>

          {/* Right Column: Charts + Saved History */}
          <div className="lg:col-span-7 space-y-6">
            <SubjectChart
              subjectStats={subjectStats}
              dailyActivity={dailyActivity}
              selectedSubjectFilter={filters.subject}
              onSelectSubject={(subject) =>
                setFilters((prev) => ({ ...prev, subject }))
              }
            />

            <SessionHistory
              sessions={sessions}
              subjects={existingSubjects}
              filters={filters}
              sortOrder={sortOrder}
              editingId={editingSession?.id ?? null}
              onFiltersChange={setFilters}
              onSortOrderChange={setSortOrder}
              onEditSession={handleEditSession}
              onDeleteSession={handleDeleteSession}
              onFocusAddForm={() => scrollToForm(true)}
            />
          </div>
        </div>
      </main>

      {/* Clean Footer with Data Controls */}
      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <p>StudySprint · All study records are saved locally in your browser.</p>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleResetSampleData}
              className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Restore sample data</span>
            </button>

            {sessions.length > 0 && (
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClearAllSessions}
                  className={`inline-flex items-center gap-1.5 font-medium cursor-pointer ${
                    confirmClearAll
                      ? 'text-red-700 font-semibold'
                      : 'text-slate-600 hover:text-red-700'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{confirmClearAll ? 'Confirm clear all logs?' : 'Clear all logs'}</span>
                </button>
                {confirmClearAll && (
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="text-slate-500 hover:text-slate-800 underline cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </footer>

      {/* Undo Delete Toast */}
      {deletedUndo && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-40 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-4 text-xs max-w-xs sm:max-w-sm"
        >
          <span className="truncate">
            Removed {deletedUndo.subject} ({deletedUndo.minutes}m)
          </span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="font-semibold text-blue-300 hover:text-blue-200 underline underline-offset-2 shrink-0 cursor-pointer"
          >
            Undo
          </button>
        </div>
      )}
    </div>
  );
}
