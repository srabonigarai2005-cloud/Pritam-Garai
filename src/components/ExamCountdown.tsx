import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ExamItem } from '../types/study';
import { diffDaysISO, formatReadableDate, getTodayISO, isValidCalendarDate } from '../utils/dateUtils';

interface ExamCountdownProps {
  exams: ExamItem[];
  onAddExam: (exam: Omit<ExamItem, 'id'>) => void;
  onDeleteExam: (id: string) => void;
}

export function ExamCountdown({ exams, onAddExam, onDeleteExam }: ExamCountdownProps) {
  const todayISO = getTodayISO();
  const [showAdd, setShowAdd] = useState(false);
  const [subject, setSubject] = useState('');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [error, setError] = useState('');

  const sortedExams = [...exams].sort((a, b) => a.date.localeCompare(b.date));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !title.trim() || !date.trim()) {
      setError('Enter subject, exam title, and date.');
      return;
    }
    if (!isValidCalendarDate(date.trim())) {
      setError('Enter a valid calendar date.');
      return;
    }
    onAddExam({
      subject: subject.trim(),
      title: title.trim(),
      date: date.trim(),
    });
    setSubject('');
    setTitle('');
    setDate('');
    setError('');
    setShowAdd(false);
  };

  return (
    <section
      aria-label="Exam countdown"
      className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Exam Countdown</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Keep upcoming test dates visible while planning revisions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowAdd((prev) => !prev);
            setError('');
          }}
          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{showAdd ? 'Close' : 'Add Exam'}</span>
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleSubmit} noValidate className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              placeholder="Subject (e.g. Science)"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              aria-label="Exam subject"
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <input
              type="text"
              placeholder="Exam title (e.g. Finals)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-label="Exam title"
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <input
              type="date"
              min={todayISO}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              aria-label="Exam date"
              className="px-3 py-2 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 cursor-pointer"
            >
              Save Exam
            </button>
          </div>
        </form>
      )}

      {sortedExams.length === 0 ? (
        <p className="text-xs text-slate-500 py-2">
          No upcoming exams added. Click “Add Exam” to track a test date.
        </p>
      ) : (
        <div className="divide-y divide-slate-100">
          {sortedExams.map((exam) => {
            const daysLeft = diffDaysISO(todayISO, exam.date);
            const countdownLabel =
              daysLeft > 1
                ? `${daysLeft} days left`
                : daysLeft === 1
                ? 'Tomorrow'
                : daysLeft === 0
                ? 'Today'
                : `${Math.abs(daysLeft)}d ago`;

            return (
              <div key={exam.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 truncate">
                    {exam.subject} · {exam.title}
                  </div>
                  <div className="text-xs text-slate-500 font-mono tabular-nums">
                    {formatReadableDate(exam.date, todayISO)} ({exam.date})
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-xs font-mono font-semibold tabular-nums ${
                      daysLeft <= 3 && daysLeft >= 0 ? 'text-amber-700' : 'text-slate-700'
                    }`}
                  >
                    {countdownLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteExam(exam.id)}
                    aria-label={`Remove ${exam.subject} exam`}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
