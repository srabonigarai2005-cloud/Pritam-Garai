import React, { useEffect, useState } from 'react';
import { StudySession } from '../types/study';
import { COMMON_SUBJECTS } from '../utils/storage';
import { getTodayISO, isFutureDate, isValidCalendarDate } from '../utils/dateUtils';

interface SessionFormProps {
  editingSession: StudySession | null;
  prefillSubject: string | null;
  prefillMinutes: number | null;
  existingSubjects: string[];
  onSaveSession: (data: Omit<StudySession, 'id' | 'createdAt'>, editingId?: string) => void;
  onCancelEdit: () => void;
  formRef: React.RefObject<HTMLDivElement | null>;
  subjectInputRef: React.RefObject<HTMLInputElement | null>;
}

interface FormErrors {
  date?: string;
  subject?: string;
  minutes?: string;
  confidence?: string;
}

const CONFIDENCE_LEVELS = [
  { value: 1, label: '1 · Struggling' },
  { value: 2, label: '2 · Unsure' },
  { value: 3, label: '3 · Okay' },
  { value: 4, label: '4 · Good' },
  { value: 5, label: '5 · Mastered' },
];

export function SessionForm({
  editingSession,
  prefillSubject,
  prefillMinutes,
  existingSubjects,
  onSaveSession,
  onCancelEdit,
  formRef,
  subjectInputRef,
}: SessionFormProps) {
  const todayISO = getTodayISO();

  const [date, setDate] = useState(todayISO);
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [minutes, setMinutes] = useState('45');
  const [confidence, setConfidence] = useState<number>(3);
  const [errors, setErrors] = useState<FormErrors>({});
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    if (editingSession) {
      setDate(editingSession.date);
      setSubject(editingSession.subject);
      setTopic(editingSession.topic ?? '');
      setMinutes(String(editingSession.minutes));
      setConfidence(editingSession.confidence);
      setErrors({});
      setSavedNotice('');
    }
  }, [editingSession]);

  useEffect(() => {
    if (prefillSubject && !editingSession) {
      setSubject(prefillSubject);
      setErrors((prev) => ({ ...prev, subject: undefined }));
    }
  }, [prefillSubject, editingSession]);

  useEffect(() => {
    if (prefillMinutes && prefillMinutes > 0 && !editingSession) {
      setMinutes(String(prefillMinutes));
      setErrors((prev) => ({ ...prev, minutes: undefined }));
    }
  }, [prefillMinutes, editingSession]);

  const subjectSuggestions = Array.from(
    new Set([...existingSubjects, ...COMMON_SUBJECTS])
  ).slice(0, 8);

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {};
    const currentToday = getTodayISO();

    if (!date.trim()) {
      nextErrors.date = 'Date is required.';
    } else if (!isValidCalendarDate(date.trim())) {
      nextErrors.date = 'Enter a valid calendar date (YYYY-MM-DD).';
    } else if (isFutureDate(date.trim(), currentToday)) {
      nextErrors.date = 'Date cannot be in the future.';
    }

    const trimmedSubject = subject.trim();
    if (!trimmedSubject) {
      nextErrors.subject = 'Subject is required.';
    } else if (trimmedSubject.length > 60) {
      nextErrors.subject = 'Subject must be 60 characters or fewer.';
    }

    const trimmedMinutes = minutes.trim();
    const parsedMinutes = Number(trimmedMinutes);
    if (!trimmedMinutes) {
      nextErrors.minutes = 'Minutes studied is required.';
    } else if (!Number.isFinite(parsedMinutes) || parsedMinutes <= 0) {
      nextErrors.minutes = 'Minutes must be a positive number greater than 0.';
    } else if (!Number.isInteger(parsedMinutes)) {
      nextErrors.minutes = 'Enter whole minutes (for example, 45).';
    } else if (parsedMinutes > 1440) {
      nextErrors.minutes = 'Single session cannot exceed 1440 minutes (24 hours).';
    }

    if (!Number.isInteger(confidence) || confidence < 1 || confidence > 5) {
      nextErrors.confidence = 'Select a confidence rating from 1 to 5.';
    }

    return nextErrors;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setSavedNotice('');
      return;
    }

    onSaveSession(
      {
        date: date.trim(),
        subject: subject.trim(),
        topic: topic.trim() || undefined,
        minutes: Number(minutes.trim()),
        confidence,
      },
      editingSession?.id
    );

    setErrors({});
    if (editingSession) {
      setSavedNotice('Session updated.');
    } else {
      setSavedNotice('Session logged to your study planner.');
      setTopic('');
      setMinutes('45');
      setConfidence(3);
      setDate(getTodayISO());
      setSubject('');
    }
  };

  const handleResetOrCancel = () => {
    setErrors({});
    setSavedNotice('');
    if (editingSession) {
      onCancelEdit();
      setDate(getTodayISO());
      setSubject('');
      setTopic('');
      setMinutes('45');
      setConfidence(3);
    } else {
      setDate(getTodayISO());
      setSubject('');
      setTopic('');
      setMinutes('45');
      setConfidence(3);
    }
  };

  return (
    <section
      ref={formRef}
      id="log-session"
      aria-label={editingSession ? 'Edit study session' : 'Log a study session'}
      className="bg-white border border-slate-200 rounded-xl p-5"
    >
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {editingSession ? 'Edit Study Session' : 'Log Study Session'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {editingSession
              ? 'Update details below — totals and alerts refresh immediately.'
              : 'Record date, subject, duration, and confidence.'}
          </p>
        </div>
        {editingSession && (
          <button
            type="button"
            onClick={handleResetOrCancel}
            className="text-xs font-medium text-slate-600 hover:text-slate-900 underline underline-offset-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            Cancel edit
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate className="pt-4 space-y-4">
        {/* Date & Minutes Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="session-date" className="block text-xs font-medium text-slate-700">
              Date <span className="text-red-600">*</span>
            </label>
            <input
              id="session-date"
              type="date"
              max={todayISO}
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                if (errors.date) setErrors((prev) => ({ ...prev, date: undefined }));
              }}
              aria-invalid={Boolean(errors.date)}
              className={`w-full px-3 py-2.5 text-sm font-mono tabular-nums bg-slate-50 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white ${
                errors.date ? 'border-red-400 bg-red-50/40' : 'border-slate-300'
              }`}
            />
            {errors.date && (
              <p role="alert" className="text-xs text-red-600">
                {errors.date}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="session-minutes" className="block text-xs font-medium text-slate-700">
                Minutes studied <span className="text-red-600">*</span>
              </label>
              <div className="flex items-center gap-1">
                {[25, 45, 60].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setMinutes(String(preset));
                      if (errors.minutes) setErrors((prev) => ({ ...prev, minutes: undefined }));
                    }}
                    className={`px-1.5 py-0.5 text-[11px] font-mono rounded transition-colors cursor-pointer ${
                      minutes === String(preset)
                        ? 'bg-blue-100 text-blue-800 font-semibold'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {preset}m
                  </button>
                ))}
              </div>
            </div>
            <input
              id="session-minutes"
              type="number"
              inputMode="numeric"
              min="1"
              max="1440"
              step="1"
              placeholder="e.g. 45"
              value={minutes}
              onChange={(e) => {
                setMinutes(e.target.value);
                if (errors.minutes) setErrors((prev) => ({ ...prev, minutes: undefined }));
              }}
              aria-invalid={Boolean(errors.minutes)}
              className={`w-full px-3 py-2.5 text-sm font-mono tabular-nums bg-slate-50 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white ${
                errors.minutes ? 'border-red-400 bg-red-50/40' : 'border-slate-300'
              }`}
            />
            {errors.minutes && (
              <p role="alert" className="text-xs text-red-600">
                {errors.minutes}
              </p>
            )}
          </div>
        </div>

        {/* Subject */}
        <div className="space-y-1.5">
          <label htmlFor="session-subject" className="block text-xs font-medium text-slate-700">
            Subject <span className="text-red-600">*</span>
          </label>
          <input
            ref={subjectInputRef}
            id="session-subject"
            type="text"
            placeholder="e.g. Maths, Science, History"
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
            }}
            aria-invalid={Boolean(errors.subject)}
            className={`w-full px-3 py-2.5 text-sm bg-slate-50 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white ${
              errors.subject ? 'border-red-400 bg-red-50/40' : 'border-slate-300'
            }`}
          />
          <div className="flex flex-wrap gap-1.5 pt-1" aria-label="Quick subject suggestions">
            {subjectSuggestions.map((item) => {
              const active = subject.trim().toLowerCase() === item.toLowerCase();
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setSubject(item);
                    if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
          {errors.subject && (
            <p role="alert" className="text-xs text-red-600">
              {errors.subject}
            </p>
          )}
        </div>

        {/* Topic (Optional) */}
        <div className="space-y-1.5">
          <label htmlFor="session-topic" className="block text-xs font-medium text-slate-700">
            Topic or note <span className="text-slate-400 font-normal">(optional)</span>
          </label>
          <input
            id="session-topic"
            type="text"
            maxLength={100}
            placeholder="e.g. Algebra, Chemical Bonding"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
          />
        </div>

        {/* Confidence Rating 1-5 */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="block text-xs font-medium text-slate-700">
              Confidence level (1 to 5) <span className="text-red-600">*</span>
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              Selected: {CONFIDENCE_LEVELS.find((c) => c.value === confidence)?.label}
            </span>
          </div>
          <div
            className="grid grid-cols-5 gap-2"
            role="radiogroup"
            aria-label="Confidence rating from 1 to 5"
          >
            {CONFIDENCE_LEVELS.map((level) => {
              const selected = confidence === level.value;
              return (
                <button
                  key={level.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setConfidence(level.value);
                    if (errors.confidence) setErrors((prev) => ({ ...prev, confidence: undefined }));
                  }}
                  className={`min-h-[44px] py-2 px-1 text-center rounded-lg border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    selected
                      ? 'bg-blue-600 text-white border-blue-600 font-semibold'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="text-sm font-mono tabular-nums">{level.value}</div>
                </button>
              );
            })}
          </div>
          <div className="flex justify-between text-[11px] text-slate-400 px-0.5">
            <span>Struggling</span>
            <span>Mastered</span>
          </div>
          {errors.confidence && (
            <p role="alert" className="text-xs text-red-600">
              {errors.confidence}
            </p>
          )}
        </div>

        {/* Submit Actions */}
        <div className="pt-2 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            className="flex-1 sm:flex-none px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 active:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            {editingSession ? 'Save Changes' : 'Add Study Session'}
          </button>

          {editingSession && (
            <button
              type="button"
              onClick={handleResetOrCancel}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
          )}
        </div>

        {savedNotice && (
          <p role="status" className="text-xs font-medium text-emerald-700 pt-1">
            {savedNotice}
          </p>
        )}
      </form>
    </section>
  );
}
