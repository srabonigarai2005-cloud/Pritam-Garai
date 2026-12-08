import { AlertTriangle, CheckCircle2, Info, ArrowRight } from 'lucide-react';
import { SmartAlert } from '../types/study';

interface SmartAlertsBannerProps {
  alerts: SmartAlert[];
  onReviseSubject: (subject: string) => void;
}

export function SmartAlertsBanner({ alerts, onReviseSubject }: SmartAlertsBannerProps) {
  if (alerts.length === 0) return null;

  return (
    <section aria-label="Smart study alerts" className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-700">Smart Alerts</h2>
        <span className="text-xs text-slate-500 tabular-nums">
          {alerts.length} {alerts.length === 1 ? 'update' : 'updates'} based on your logs
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {alerts.map((alert) => {
          const styles =
            alert.severity === 'warning'
              ? {
                  container: 'bg-amber-50/70 border-amber-200 text-amber-950',
                  icon: 'text-amber-700',
                  label: 'Action needed',
                  IconComponent: AlertTriangle,
                }
              : alert.severity === 'success'
              ? {
                  container: 'bg-emerald-50/70 border-emerald-200 text-emerald-950',
                  icon: 'text-emerald-700',
                  label: 'On track',
                  IconComponent: CheckCircle2,
                }
              : {
                  container: 'bg-blue-50/70 border-blue-200 text-slate-900',
                  icon: 'text-blue-700',
                  label: 'Weekly pace',
                  IconComponent: Info,
                };

          const Icon = styles.IconComponent;

          return (
            <div
              key={alert.id}
              role="status"
              className={`border rounded-xl p-4 flex flex-col justify-between gap-3 ${styles.container}`}
            >
              <div className="flex items-start gap-3">
                <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${styles.icon}`} aria-hidden="true" />
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-medium text-slate-600">{styles.label}</div>
                  <p className="text-sm font-semibold leading-snug">{alert.title}</p>
                  <p className="text-xs text-slate-600 leading-relaxed">{alert.description}</p>
                </div>
              </div>

              {alert.subject && (
                <div className="pl-7">
                  <button
                    type="button"
                    onClick={() => onReviseSubject(alert.subject!)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 hover:underline underline-offset-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
                  >
                    <span>Log {alert.subject} session</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
