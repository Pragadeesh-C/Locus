import { useDevices } from '../DeviceContext';
import { DeviceIcon } from './DeviceIcon';
import { Check, WifiOff } from 'lucide-react';

export function DeviceSelector({ selected, onChange }: { selected: string[]; onChange: (s: string[]) => void }) {
  const { devices } = useDevices();
  const others = devices
    .filter(d => !d.isCurrent)
    .sort((a, b) => {
      if (a.status === b.status) return a.name.localeCompare(b.name);
      return a.status === 'online' ? -1 : 1;
    });

  const hasOfflineSelected = selected.some(id => {
    const d = devices.find(dev => dev.id === id);
    return d && d.status === 'offline';
  });

  function toggle(id: string) {
    onChange(selected.includes(id) ? selected.filter(x => x !== id) : [...selected, id]);
  }

  return (
    <div>
      <label className="block text-[9px] text-t3 uppercase tracking-widest mb-2 font-bold">Target Devices</label>
      <div className="flex flex-wrap gap-1.5">
        {others.map(d => {
          const on = selected.includes(d.id);
          const offline = d.status === 'offline';
          return (
            <button
              key={d.id}
              onClick={() => toggle(d.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] border transition-all ${
                on
                  ? offline
                    ? 'bg-amber/5 border-amber/25 text-amber'
                    : 'bg-acc/10 border-acc/25 text-acc'
                  : offline
                    ? 'border-border text-t3/50 hover:border-border-h'
                    : 'border-border text-t3 hover:border-border-h'
              }`}
            >
              <DeviceIcon type={d.type} size={10} className={offline ? 'opacity-50' : ''} />
              <span className={offline ? 'opacity-70' : ''}>{d.name}</span>
              {offline && <WifiOff size={8} className="opacity-40" />}
              {on && <Check size={9} />}
            </button>
          );
        })}
      </div>
      {hasOfflineSelected && (
        <p className="text-[8px] text-amber/70 font-mono mt-1.5 tracking-wide">
          // OFFLINE DEVICES WILL RECEIVE WHEN BACK ONLINE
        </p>
      )}
    </div>
  );
}
