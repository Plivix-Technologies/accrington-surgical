interface BrandMarkProps {
  className?: string;
}

const WEB = '/src/assets/images/accrington/web/';

export function BrandMark({ className = 'h-11 w-auto' }: BrandMarkProps) {
  return (
    <img
      src={`${WEB}logo-blue-96.webp`}
      srcSet={`${WEB}logo-blue-96.webp 1x, ${WEB}logo-blue-192.webp 2x`}
      alt=""
      width={96}
      height={87}
      className={`shrink-0 object-contain ${className}`}
    />
  );
}
