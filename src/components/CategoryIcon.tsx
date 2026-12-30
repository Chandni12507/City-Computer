import {
  Laptop,
  Monitor,
  Cpu,
  HardDrive,
  MemoryStick,
  CircuitBoard,
  Keyboard,
  Wifi,
  Printer,
  Cable,
  Wrench,
  RefreshCw,
  PcCase,
  Fan,
  Package,
} from 'lucide-react';

export function CategoryIcon({
  iconKey,
  className = 'w-5 h-5',
}: {
  iconKey?: string;
  className?: string;
}) {
  switch (iconKey) {
    case 'laptop':
      return <Laptop className={className} />;
    case 'desktop':
    case 'pc':
      return <PcCase className={className} />;
    case 'wrench':
      return <Wrench className={className} />;
    case 'cpu':
      return <Cpu className={className} />;
    case 'gpu':
      return <Fan className={className} />;
    case 'board':
      return <CircuitBoard className={className} />;
    case 'ram':
      return <MemoryStick className={className} />;
    case 'storage':
      return <HardDrive className={className} />;
    case 'monitor':
      return <Monitor className={className} />;
    case 'keyboard':
      return <Keyboard className={className} />;
    case 'cable':
      return <Cable className={className} />;
    case 'wifi':
      return <Wifi className={className} />;
    case 'printer':
      return <Printer className={className} />;
    case 'recycle':
      return <RefreshCw className={className} />;
    default:
      return <Package className={className} />;
  }
}
