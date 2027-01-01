import { Photo } from './Photo.tsx';
import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import type { ProductImage } from '../shared/types.ts';

interface ProductImageFrameProps {
  image: ProductImage | undefined;
  productName: string;
  aspectClass?: string;
  fit?: 'contain' | 'cover';
  hoverZoom?: boolean;
  sizes?: string;
  eager?: boolean;
  /** Marks the photo so it can travel between its card and its page. */
  cardSlug?: string;
  isPagePhoto?: boolean;
}

/** Product photo on white. Shows a plain notice when no approved photo exists yet. */
export function ProductImageFrame({
  image,
  productName,
  aspectClass = 'aspect-[4/3]',
  fit = 'contain',
  hoverZoom = false,
  sizes = '(min-width: 1024px) 50vw, 100vw',
  eager = false,
  cardSlug,
  isPagePhoto = false,
}: ProductImageFrameProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (image && image.approvalStatus === 'approved' && image.url && !imgFailed) {
    const padClass = fit === 'contain' ? 'p-4 sm:p-6' : '';
    const objectClass = fit === 'contain' ? 'object-contain' : 'object-cover';

    return (
      <div
        data-card-photo={cardSlug}
        data-page-photo={isPagePhoto || undefined}
        className={`relative w-full ${aspectClass} bg-white overflow-hidden flex items-center justify-center ${padClass}`}
      >
        <Photo
          src={image.url}
          alt={image.altText || productName}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`h-full w-full ${objectClass} ${
            hoverZoom ? 'transition-transform duration-500 ease-out group-hover:scale-[1.05]' : ''
          }`}
          sizes={sizes}
          loading={eager ? 'eager' : 'lazy'}
        />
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
      <p className="text-sm font-medium text-[#374151]">Photo coming soon</p>
      <p className="mt-1 text-xs text-[#6B7280] max-w-[26ch] leading-relaxed">
        {productName}
      </p>
    </div>
  );
}
