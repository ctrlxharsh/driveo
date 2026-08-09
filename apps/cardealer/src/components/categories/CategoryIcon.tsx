import React from 'react';
import {
  Shield,
  Car,
  Flame,
  Truck,
  Zap,
  Leaf,
  Users,
  Crown,
  Gauge,
  Tag,
  LayoutGrid
} from 'lucide-react';

interface CategoryIconProps {
  iconName?: string;
  className?: string;
}

export default function CategoryIcon({ iconName, className = 'w-5 h-5' }: CategoryIconProps) {
  switch (iconName) {
    case 'Shield':
    case '🚙':
      return <Shield className={className} />;
    case 'Car':
    case '🚗':
      return <Car className={className} />;
    case 'Flame':
    case '🏎️':
      return <Flame className={className} />;
    case 'Truck':
    case '🛻':
      return <Truck className={className} />;
    case 'Zap':
    case '⚡':
      return <Zap className={className} />;
    case 'Leaf':
    case '🌿':
      return <Leaf className={className} />;
    case 'Users':
    case '👨‍👩‍👧':
      return <Users className={className} />;
    case 'Crown':
    case '💎':
      return <Crown className={className} />;
    case 'Gauge':
    case '🔥':
      return <Gauge className={className} />;
    case 'Tag':
    case '💰':
      return <Tag className={className} />;
    default:
      return <LayoutGrid className={className} />;
  }
}
