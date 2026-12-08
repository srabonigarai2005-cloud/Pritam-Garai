import { Search, Pencil, Trash2, X } from 'lucide-react';
import { HistoryFilters, HistorySortOrder, StudySession } from '../types/study';
import { formatDuration } from '../utils/analytics';
import { addDaysISO, formatReadableDate, getTodayISO } from '../utils/dateUtils';

interface SessionHistoryProps {
  sessions: StudySession[];
  subjects: string[];
  filters: HistoryFilters;
  sortOrder: HistorySortOrder;
  editingId: string | null;
  onFiltersChange: (next: HistoryFilters) => void;
  onSortOrderChange: (sort: HistorySortOrder) => void;
  onEditSession: (session: StudySession) => void;
  onDeleteSession: (id: string) => void;
  onFocusAddForm: () => void;
}

const CONFIDENCE_TEXT: Record<number, string> = {
  1: '1/5 Struggling',
  2: '2/5 Unsure',
  3: '3/5 Okay',
  4: '4/5 Good',
  5: '5/5 Mastered',
};

export function SessionHistory({
  sessions,
  subjects,
  filters,
  sortOrder,
  editingId,
  onFiltersChange,
  onSortOrderChange,
  onEditSession,
  onDeleteSession,
  onFocusAddForm,
}: SessionHistoryProps) {
  const todayISO = getTodayISO();

  const handleQuickRange = (range: 'all' | '7d' | '30d') => {
    if (range === 'all') {
      onFiltersChange({ ...filters, quickRange: 'all', dateFrom: '', dateTo: '' });
    } else if (range === '7d') {
      onFiltersChange({
        ...filters,
        quickRange: '7d',
        dateFrom: addDaysISO(todayISO, -6),
        dateTo: todayISO,
      });
    } else {
      onFiltersChange({
        ...filters,
        quickRange: '30d',
        dateFrom: addDaysISO(todayISO, -29),
        dateTo: todayISO,
      });
    }
  };

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.subject !== '' ||
    filters.dateFrom !== '' ||
    filters.dateTo !== '';

  const filteredSessions = sessions
    .filter((s) => {
      if (filters.subject && s.subject.toLowerCase() !== filters.subject.toLowerCase()) {
        return false;
      }
      if (filters.dateFrom && s.date < filters.dateFrom) {
        return false;
      }
      if (filters.dateTo && s.date > filters.dateTo) {
        return false;
      }
      if (filters.search.trim()) {
        const q = filters.search.trim().toLowerCase();
        const matchSubject = s.subject.toLowerCase().includes(q);
        const matchTopic = (s.topic ?? '').toLowerCase().includes(q);
        if (!matchSubject && !matchTopic) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortOrder === 'newest') {
        if (b.date !== a.date) return b.date.localeCompare(a.date);
        return b.createdAt - a.createdAt;
      }
      if (sortOrder === 'oldest') {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return a.createdAt - b.createdAt;
      }
      if (sortOrder === 'longest') {
        return b.minutes - a.minutes;
      }
      return a.confidence - b.confidence;
    });

  const clearFilters = () => {
    onFiltersChange({
      search: '',
      subject: '',
      dateFrom: '',
      dateTo: '',
      quickRange: 'all',
    });
  };

  return (
    <section
      id="history"
      aria-label="Saved study session history"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      {/* Header + Filter Controls */}
      <div className="p-5 border-b border-slate-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Saved Study History</h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Showing {filteredSessions.length} of {sessions.length}{' '}
              {sessions.length === 1 ? 'session' : 'sessions'} · Stored locally in your browser
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="history-sort" className="text-xs text-slate-500 shrink-0">
              Sort:
            </label>
            <select
              id="history-sort"
              value={sortOrder}
              onChange={(e) => onSortOrderChange(e.target.value as HistorySortOrder)}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="longest">Longest duration</option>
              <option value="lowest-confidence">Lowest confidence</option>
            </select>
          </div>
        </div>

        {/* Search + Subject + Date Range Filter Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          {/* Search */}
          <div className="lg:col-span-4 relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="history-search" className="sr-only">
              Search sessions by subject or topic
            </label>
            <input
              id="history-search"
              type="search"
              placeholder="Search subject or topic..."
              value={filters.search}
              onChange={(e) =>
                onFiltersChange({ ...filters, search: e.target.value })
              }
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
            />
          </div>

          {/* Subject Filter */}
          <div className="lg:col-span-3">
            <label htmlFor="history-subject-filter" className="sr-only">
              Filter by subject
            </label>
            <select
              id="history-subject-filter"
              value={filters.subject}
              onChange={(e) =>
                onFiltersChange({ ...filters, subject: e.target.value })
              }
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
            >
              <option value="">All subjects</option>
              {subjects.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          </div>

          {/* Date Range Inputs */}
          <div className="sm:col-span-2 lg:col-span-5 flex flex-wrap sm:flex-nowrap items-center gap-2">
            <div className="flex-1 min-w-[120px]">
              <label htmlFor="filter-date-from" className="sr-only">
                From date
              </label>
              <input
                id="filter-date-from"
                type="date"
                aria-label="Filter from date"
                value={filters.dateFrom}
                onChange={(e) =>
                  onFiltersChange({
                    ...filters,
                    dateFrom: e.target.value,
                    quickRange: 'custom',
                  })
                }
                className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
              />
            </div>
            <span className="text-xs text-slate-400 shrink-0">to</span>
            <div className="flex-1 min-w-[120px]">
              <label htmlFor="filter-date-to" className="sr-only">
                To date
              </label>
              <input
                id="filter-date-to"
                type="date"
                aria-label="Filter to date"
                value={filters.dateTo}
                onChange={(e) =>
                  onFiltersChange({
                    ...filters,
                    dateTo: e.target.value,
                    quickRange: 'custom',
                  })
                }
                className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
              />
            </div>
          </div>
        </div>

        {/* Quick Date Presets + Clear */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { key: 'all', label: 'All dates' },
                { key: '7d', label: 'Last 7 days' },
                { key: '30d', label: 'Last 30 days' },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => handleQuickRange(item.key)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filters.quickRange === item.key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer whitespace-nowrap shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Empty States or Data List */}
      {sessions.length === 0 ? (
        <div className="p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-800">No study sessions saved yet</p>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Add your first study session to see weekly totals, subject charts, weakest-subject
            insights, and smart revision alerts.
          </p>
          <button
            type="button"
            onClick={onFocusAddForm}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer"
          >
            Log First Entry
          </button>
        </div>
      ) : filteredSessions.length === 0 ? (
        <div className="p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-800">No sessions match your filters</p>
          <p className="text-xs text-slate-500">
            Try widening your date range or clearing the search term.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Date</th>
                  <th className="py-3 px-4">Subject & Topic</th>
                  <th className="py-3 px-4 text-right">Duration</th>
                  <th className="py-3 px-4">Confidence</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredSessions.map((session) => {
                  const isEditing = editingId === session.id;
                  const confidenceColor =
                    session.confidence <= 2
                      ? 'text-amber-700'
                      : session.confidence >= 4
                      ? 'text-emerald-700'
                      : 'text-slate-700';

                  return (
                    <tr
                      key={session.id}
                      className={`transition-colors ${
                        isEditing ? 'bg-blue-50/60' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <div className="font-medium text-slate-900">
                          {formatReadableDate(session.date, todayISO)}
                        </div>
                        <div className="text-xs font-mono text-slate-400 tabular-nums">
                          {session.date}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{session.subject}</div>
                        {session.topic && (
                          <div className="text-xs text-slate-500">{session.topic}</div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono font-medium text-slate-900 tabular-nums">
                        {formatDuration(session.minutes)}
                      </td>

                      <td className={`py-3.5 px-4 whitespace-nowrap text-xs font-medium tabular-nums ${confidenceColor}`}>
                        {CONFIDENCE_TEXT[session.confidence] ?? `${session.confidence}/5`}
                      </td>

                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onEditSession(session)}
                            aria-label={`Edit ${session.subject} session on ${session.date}`}
                            className="p-2 text-slate-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSession(session.id)}
                            aria-label={`Delete ${session.subject} session on ${session.date}`}
                            className="p-2 text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card-Row List (Unboxed metadata, 44px touch targets) */}
          <div className="md:hidden divide-y divide-slate-200">
            {filteredSessions.map((session) => {
              const isEditing = editingId === session.id;
              const confidenceColor =
                session.confidence <= 2
                  ? 'text-amber-700'
                  : session.confidence >= 4
                  ? 'text-emerald-700'
                  : 'text-slate-700';

              return (
                <div
                  key={session.id}
                  className={`p-4 space-y-2.5 ${isEditing ? 'bg-blue-50/60' : ''}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {session.subject}
                        {session.topic ? ` · ${session.topic}` : ''}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 tabular-nums">
                        <span>{formatReadableDate(session.date, todayISO)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-slate-700 font-medium">
                          {formatDuration(session.minutes)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-medium ${confidenceColor}`}>
                          Confidence {session.confidence}/5
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditSession(session)}
                        aria-label={`Edit ${session.subject} session`}
                        className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-slate-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSession(session.id)}
                        aria-label={`Delete ${session.subject} session`}
                        className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
