import { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, ArrowUpRight } from 'lucide-react';

interface FocusTimerProps {
  onUseElapsedMinutes: (minutes: number) => void;
}

const PRESET_MINUTES = [15, 25, 45];

export function FocusTimer({ onUseElapsedMinutes }: FocusTimerProps) {
  const [presetMinutes, setPresetMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);

  const endTimestampRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isRunning) return;

    endTimestampRef.current = Date.now() + secondsLeft * 1000;

    const interval = window.setInterval(() => {
      if (!endTimestampRef.current) return;
      const remaining = Math.max(0, Math.round((endTimestampRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining === 0) {
        setIsRunning(false);
        endTimestampRef.current = null;
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [isRunning]);

  const handleSelectPreset = (mins: number) => {
    setIsRunning(false);
    endTimestampRef.current = null;
    setPresetMinutes(mins);
    setSecondsLeft(mins * 60);
  };

  const handleReset = () => {
    setIsRunning(false);
    endTimestampRef.current = null;
    setSecondsLeft(presetMinutes * 60);
  };

  const elapsedSeconds = presetMinutes * 60 - secondsLeft;
  const elapsedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
  const canLog = elapsedSeconds >= 30 || secondsLeft === 0;

  const displayMins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const displaySecs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <section
      aria-label="Focus timer"
      className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Focus Timer</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Run a timed study sprint and send the minutes straight to your log.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {PRESET_MINUTES.map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => handleSelectPreset(mins)}
              className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                presetMinutes === mins
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {mins}m
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
        <div className="font-mono text-4xl font-semibold text-slate-900 tabular-nums tracking-tight">
          {displayMins}:{displaySecs}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsRunning((prev) => !prev)}
            disabled={secondsLeft === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {isRunning ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{elapsedSeconds > 0 && secondsLeft > 0 ? 'Resume' : 'Start'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset timer"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>

          {canLog && (
            <button
              type="button"
              onClick={() => onUseElapsedMinutes(elapsedMinutes)}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Log {elapsedMinutes}m</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
