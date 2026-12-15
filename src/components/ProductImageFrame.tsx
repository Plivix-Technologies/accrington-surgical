import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import type { ProductImage } from '../shared/types.ts';

interface ProductImageFrameProps {
  image: ProductImage | undefined;
  productName: string;
  aspectClass?: string;
  fit?: 'contain' | 'cover';
  hoverZoom?: boolean;
}

/**
 * Renders verified, business-approved surgical instrument photographs on a clean
 * clinical studio surface. Falls back transparently to an explicit "Image Needed"
 * frame if an asset is unapproved or unavailable.
 */
export function ProductImageFrame({
  image,
  productName,
  aspectClass = 'aspect-[4/3]',
  fit = 'contain',
  hoverZoom = false,
}: ProductImageFrameProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (image && image.approvalStatus === 'approved' && image.url && !imgFailed) {
    return (
      <div
        className={`relative w-full ${aspectClass} bg-white overflow-hidden flex items-center justify-center ${
          fit === 'contain' ? 'p-4 sm:p-5' : ''
        }`}
      >
        <img
          src={image.url}
          alt={image.altText || productName}
          onError={() => setImgFailed(true)}
          className={`w-full h-full transition-transform duration-500 ease-out ${
            fit === 'contain' ? 'object-contain' : 'object-cover'
          } ${hoverZoom ? 'group-hover:scale-[1.04]' : ''}`}
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      className={`w-full ${aspectClass} bg-[#F5F8FC] border-b border-[#E3EAF3] flex flex-col items-center justify-center p-5 text-center`}
      role="img"
      aria-label={`Approved photograph needed for ${productName} (${image?.assetCode || 'ASSET-PENDING'})`}
    >
      <div className="w-10 h-10 rounded-full bg-white border border-[#D4DFED] flex items-center justify-center text-[#0E3B75] mb-2.5">
        <ImageOff className="w-4 h-4" />
      </div>
      <p className="font-mono text-[11px] tracking-wider uppercase text-[#0E3B75] font-medium">
        Image Needed · {image?.assetCode || 'ASSET-PENDING'}
      </p>
      <p className="mt-1 text-xs text-[#556478] max-w-[26ch] leading-relaxed">
        Awaiting verified studio photography for {productName}
      </p>
    </div>
  );
}
