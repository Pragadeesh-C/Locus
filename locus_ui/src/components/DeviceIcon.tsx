import { Laptop, Smartphone, Server, Globe, Tablet } from 'lucide-react';
import type { DeviceType } from '../types';

const icons: Record<DeviceType, typeof Laptop> = {
  laptop: Laptop,
  phone: Smartphone,
  server: Server,
  browser: Globe,
  tablet: Tablet,
};

export function DeviceIcon({ type, size = 18, className = '' }: { type: DeviceType; size?: number; className?: string }) {
  const Icon = icons[type] ?? Laptop;
  return <Icon size={size} className={className} />;
}
