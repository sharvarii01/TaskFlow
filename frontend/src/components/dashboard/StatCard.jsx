export default function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'brand',
  onClick,
}) {
  const TONES = {
    brand: {
      iconBg: 'bg-brand-50 text-brand-600 ring-brand-100',
      value: 'text-slate-900',
    },
    emerald: {
      iconBg: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
      value: 'text-slate-900',
    },
    amber: {
      iconBg: 'bg-amber-50 text-amber-600 ring-amber-100',
      value: 'text-slate-900',
    },
    blue: {
      iconBg: 'bg-blue-50 text-blue-600 ring-blue-100',
      value: 'text-slate-900',
    },
    rose: {
      iconBg: 'bg-rose-50 text-rose-600 ring-rose-100',
      value: value > 0 ? 'text-rose-600' : 'text-slate-900',
    },
  };

  const style = TONES[tone] || TONES.brand;
  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`tf-card flex w-full items-start justify-between p-5 text-left transition-all duration-150 ${
        onClick ? 'cursor-pointer hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-soft' : ''
      }`}
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
        <p className={`mt-2 font-display text-3xl font-bold tracking-tight ${style.value}`}>
          {value}
        </p>
        {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      </div>
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${style.iconBg}`}
      >
        <Icon className="h-5 w-5" />
      </div>
    </Wrapper>
  );
}
