import {
  Camera,
  Feather,
  Film,
  Mic,
  Smile,
  Sparkles,
} from 'lucide-react';
import type { MemoryType } from '@/types';

export function MemoryTypeIcon({
  type,
  className = 'h-5 w-5',
}: {
  type: MemoryType;
  className?: string;
}) {
  switch (type) {
    case 'written':
      return <Feather className={className} />;
    case 'photo':
      return <Camera className={className} />;
    case 'voice':
      return <Mic className={className} />;
    case 'video':
      return <Film className={className} />;
    case 'promise':
      return <Sparkles className={className} />;
    case 'inside_joke':
      return <Smile className={className} />;
  }
}
