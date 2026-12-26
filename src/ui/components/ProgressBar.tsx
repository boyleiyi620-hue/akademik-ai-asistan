export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div>
      {label && <div className="mb-1 flex justify-between text-xs text-slate-600"><span>{label}</span><span>{pct}%</span></div>}
      <div className="h-2 w-full rounded-full bg-slate-200" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label || 'İlerleme'}>
        <div className="h-2 rounded-full bg-brand-700 transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
