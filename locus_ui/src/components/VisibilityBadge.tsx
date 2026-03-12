import type { Visibility } from '../types';
import { Lock, Globe, Share2 } from 'lucide-react';

const map: Record<Visibility, { icon: typeof Lock; label: string; color: string }> = {
  private: { icon: Lock, label: 'PVT', color: 'text-amber bg-amber/8 border-amber/15' },
  shared:  { icon: Share2, label: 'HUB', color: 'text-sec bg-sec/8 border-sec/15' },
  public:  { icon: Globe, label: 'PUB', color: 'text-acc bg-acc/8 border-acc/15' },
};

export function VisibilityBadge({ visibility }: { visibility: Visibility }) {
  const m = map[visibility];
  const Icon = m.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8px] font-bold tracking-widest border ${m.color}`}>
      <Icon size={8} /> {m.label}
    </span>
  );
}
