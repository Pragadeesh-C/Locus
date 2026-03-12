const opts = [
  { label: '5m', val: 300 },
  { label: '1h', val: 3600 },
  { label: '24h', val: 86400 },
  { label: '7d', val: 604800 },
  { label: '∞', val: 0 },
];

export function TTLSelector({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <label className="block text-[9px] text-t3 uppercase tracking-widest mb-2 font-bold">Expiry</label>
      <div className="flex gap-1.5">
        {opts.map(o => (
          <button
            key={o.val}
            onClick={() => onChange(o.val)}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-bold border transition-all ${
              value === o.val
                ? 'bg-acc/10 border-acc/25 text-acc'
                : 'border-border text-t3 hover:border-border-h'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
