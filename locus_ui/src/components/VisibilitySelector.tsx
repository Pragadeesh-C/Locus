import type { Visibility } from '../types';
import { Lock, Share2 } from 'lucide-react';

const opts: { value: Visibility; icon: typeof Lock; label: string; desc: string }[] = [
  { value: 'private', icon: Lock, label: 'PRIVATE', desc: 'Device-to-device' },
  { value: 'shared', icon: Share2, label: 'SHARED', desc: 'Hub storage' },
];

export function VisibilitySelector({ value, onChange }: { value: Visibility; onChange: (v: Visibility) => void }) {
  return (
    <div className="flex gap-2">
      {opts.map(o => {
        const active = value === o.value;
        const Icon = o.icon;
        return (
          <button
            key={o.value}
            onClick={() => onChange(o.value)}
            className={`flex-1 flex flex-col items-center gap-1 py-2.5 rounded-xl border text-[10px] transition-all ${
              active
                ? 'bg-acc/8 border-acc/25 text-acc'
                : 'border-border text-t3 hover:border-border-h hover:text-t2'
            }`}
          >
            <Icon size={14} />
            <span className="font-bold tracking-wider">{o.label}</span>
            <span className="text-[8px] text-t3">{o.desc}</span>
          </button>
        );
      })}
    </div>
  );
}
