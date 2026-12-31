import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import type { ProductImage } from '../shared/types.ts';

interface ProductImageFrameProps {
  image: ProductImage | undefined;
  secondaryImage?: ProductImage | undefined;
  productName: string;
  aspectClass?: string;
  fit?: 'contain' | 'cover';
  hoverZoom?: boolean;
}

/**
 * Renders verified, business-approved surgical instrument photographs on a clean
 * clinical studio surface with silky hover zoom and optional secondary-image crossfade.
 * Falls back transparently to an explicit "Image Needed" frame if an asset is unapproved or unavailable.
 */
export function ProductImageFrame({
  image,
  secondaryImage,
  productName,
  aspectClass = 'aspect-[4/3]',
  fit = 'contain',
  hoverZoom = false,
}: ProductImageFrameProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [secondaryFailed, setSecondaryFailed] = useState(false);
  const hasSecondary = Boolean(
    secondaryImage &&
      secondaryImage.approvalStatus === 'approved' &&
      secondaryImage.url &&
      secondaryImage.url !== image?.url &&
      !secondaryFailed
  );

  if (image && image.approvalStatus === 'approved' && image.url && !imgFailed) {
    const padClass = fit === 'contain' ? 'p-4 sm:p-6' : '';
    const objectClass = fit === 'contain' ? 'object-contain' : 'object-cover';

    return (
      <div
        className={`relative w-full ${aspectClass} bg-white overflow-hidden flex items-center justify-center ${padClass}`}
      >
        <img
          src={image.url}
          alt={image.altText || productName}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`w-full h-full ${objectClass} transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            hoverZoom ? 'group-hover:scale-[1.07]' : ''
          } ${hasSecondary ? 'group-hover:opacity-0' : ''}`}
          loading="lazy"
        />
        {hasSecondary && secondaryImage && (
          <img
            src={secondaryImage.url!}
            alt={secondaryImage.altText || productName}
            referrerPolicy="no-referrer"
            onError={() => setSecondaryFailed(true)}
            className={`absolute inset-0 w-full h-full ${padClass} ${objectClass} opacity-0 scale-[1.02] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-100 group-hover:scale-[1.06] pointer-events-none`}
            loading="lazy"
          />
        )}
      </div>
    );
  }

  return (
    <div
      className={`w-full ${aspectClass} bg-[#F6F7F9] flex flex-col items-center justify-center p-5 text-center`}
      role="img"
      aria-label={`Approved photograph needed for ${productName} (${image?.assetCode || 'ASSET-PENDING'})`}
    >
      <div className="w-9 h-9 rounded-[3px] bg-white border border-[#E5E8EC] flex items-center justify-center text-[#004489] mb-2.5">
        <ImageOff className="w-4 h-4" />
      </div>
      <p className="font-mono text-[11px] text-[#374151] font-medium">
        Photograph pending · {image?.assetCode || 'ASSET-PENDING'}
      </p>
      <p className="mt-1 text-xs text-[#6B7280] max-w-[26ch] leading-relaxed">
        {productName}
      </p>
    </div>
  );
}
