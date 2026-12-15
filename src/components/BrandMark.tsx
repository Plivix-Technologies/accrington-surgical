import { ACCRINGTON_BRAND_ASSETS } from '../shared/verifiedCatalogue.ts';

interface BrandMarkProps {
  className?: string;
  onDark?: boolean;
}

export function BrandMark({ className = 'w-9 h-9', onDark = false }: BrandMarkProps) {
  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 overflow-hidden rounded-md ${
        onDark ? 'bg-white p-1 shadow-xs' : 'bg-white'
      } ${className}`}
    >
      <img
        src={ACCRINGTON_BRAND_ASSETS.logoUrl}
        alt="Accrington Surgical emblem"
        className="w-full h-full object-contain"
        loading="eager"
      />
    </span>
  );
}
