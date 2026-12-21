import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ fullScreen = false, label = 'Loading...' }) {
  if (fullScreen) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-surface-canvas">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-soft ring-1 ring-surface-border">
          <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
        </div>
        <p className="text-sm font-medium text-slate-500">{label}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center gap-2.5 py-14">
      <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
      <p className="text-sm text-slate-500">{label}</p>
    </div>
  );
}
