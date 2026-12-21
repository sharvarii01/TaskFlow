export default function Logo({ compact = false, light = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-sm ${
          light
            ? 'bg-white/20 text-white backdrop-blur-sm'
            : 'bg-gradient-to-br from-brand-500 to-blue-500 text-white'
        }`}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M4 7.5C4 6.11929 5.11929 5 6.5 5H17.5C18.8807 5 20 6.11929 20 7.5V8.5C20 9.05228 19.5523 9.5 19 9.5H5C4.44772 9.5 4 9.05228 4 8.5V7.5Z"
            fill="currentColor"
            fillOpacity="0.92"
          />
          <path
            d="M5 14.5L9.2 18.7L19 9"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <span
            className={`font-display text-lg font-extrabold tracking-tight ${
              light ? 'text-white' : 'text-slate-900'
            }`}
          >
            Task<span className={light ? 'text-brand-100' : 'text-brand-500'}>Flow</span>
          </span>
          <p
            className={`text-[11px] font-medium ${
              light ? 'text-white/75' : 'text-slate-400'
            }`}
          >
            Own your time
          </p>
        </div>
      )}
    </div>
  );
}
