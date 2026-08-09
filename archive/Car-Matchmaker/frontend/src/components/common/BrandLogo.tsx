import React, { useState } from 'react';
import { Car } from 'lucide-react';

interface BrandLogoProps {
  brandName?: string;
  logoUrl?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const BRAND_LOGO_MAP: Record<string, string> = {
  bmw: '/brands/bmw.svg',
  tesla: '/brands/tesla.svg',
  ford: '/brands/ford.svg',
  toyota: '/brands/toyota.svg',
  chevrolet: '/brands/chevrolet.png',
  chevy: '/brands/chevrolet.png',
  tata: '/brands/tata.svg',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  brandName = '',
  logoUrl,
  className = '',
  size = 'md',
}) => {
  const [hasError, setHasError] = useState(false);

  const nameLower = brandName.trim().toLowerCase();
  
  let resolvedUrl = logoUrl;
  if (!resolvedUrl) {
    for (const [key, path] of Object.entries(BRAND_LOGO_MAP)) {
      if (nameLower.includes(key)) {
        resolvedUrl = path;
        break;
      }
    }
  }

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
  };

  const sizeClass = className || iconSizes[size] || iconSizes.md;

  if (resolvedUrl && !hasError) {
    return (
      <img
        src={resolvedUrl}
        alt={brandName}
        className={`${sizeClass} object-contain`}
        onError={() => setHasError(true)}
      />
    );
  }

  return <Car className={`${sizeClass} text-slate-400`} />;
};
