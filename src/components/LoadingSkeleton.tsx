export function ProductCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col overflow-hidden rounded-2xl border border-[#DCE5F0] bg-white"
    >
      <div className="aspect-[4/3] w-full skeleton-shimmer" />
      <div className="p-4 space-y-2.5">
        <div className="h-3 w-20 rounded-md skeleton-shimmer" />
        <div className="h-4 w-4/5 rounded-md skeleton-shimmer" />
        <div className="h-4 w-3/5 rounded-md skeleton-shimmer" />
        <div className="pt-2 flex items-center justify-between gap-2">
          <div className="h-4 w-16 rounded-md skeleton-shimmer" />
          <div className="h-8 w-20 rounded-full skeleton-shimmer" />
        </div>
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-label="Loading products"
      className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6"
    >
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function CatalogueSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading catalogue"
      className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] py-8 sm:py-12 space-y-7"
    >
      {/* Heading skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 pb-6 border-b border-[#DCE5F0]">
        <div className="space-y-2.5 flex-1">
          <div className="h-9 sm:h-11 w-64 sm:w-96 rounded-lg skeleton-shimmer" />
          <div className="h-4 w-full max-w-md rounded-md skeleton-shimmer" />
        </div>
        <div className="h-10 w-48 rounded-lg skeleton-shimmer shrink-0" />
      </div>

      {/* Category pills skeleton */}
      <div className="flex flex-wrap gap-2">
        {['w-16', 'w-36', 'w-32', 'w-40', 'w-28', 'w-28', 'w-36'].map((w, i) => (
          <div key={i} className={`h-8 ${w} rounded-full skeleton-shimmer`} />
        ))}
      </div>

      {/* Filter bar skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-5 h-10 rounded-lg skeleton-shimmer" />
        <div className="sm:col-span-2 h-10 rounded-lg skeleton-shimmer" />
        <div className="sm:col-span-2 h-10 rounded-lg skeleton-shimmer" />
        <div className="sm:col-span-3 h-10 rounded-lg skeleton-shimmer" />
      </div>

      {/* Product cards grid skeleton */}
      <ProductGridSkeleton count={8} />
      <span className="sr-only">Loading...</span>
    </div>
  );
}

export function HomePageSkeleton() {
  return (
    <div role="status" aria-label="Loading storefront" className="min-h-screen bg-[#F3F6FA]">
      {/* Hero area skeleton */}
      <div className="bg-[#073566] pt-28 pb-12 px-[var(--gutter)]">
        <div className="mx-auto max-w-[var(--container-max)] space-y-10">
          <div className="mx-auto max-w-2xl flex flex-col items-center gap-4">
            <div className="h-10 sm:h-14 w-4/5 rounded-xl bg-white/15 animate-pulse" />
            <div className="h-5 w-3/5 rounded-lg bg-white/10 animate-pulse" />
            <div className="flex gap-3 pt-2">
              <div className="h-11 w-36 rounded-full bg-white/25 animate-pulse" />
              <div className="h-11 w-36 rounded-full bg-white/12 animate-pulse" />
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-2xl bg-white overflow-hidden">
                <div className="h-28 sm:h-32 skeleton-shimmer" />
                <div className="p-3.5 space-y-2">
                  <div className="h-3 w-20 rounded skeleton-shimmer" />
                  <div className="h-4 w-4/5 rounded skeleton-shimmer" />
                  <div className="h-3.5 w-16 rounded skeleton-shimmer" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Below-the-fold product grid skeleton */}
      <div className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] py-14 space-y-6">
        <div className="h-8 w-56 rounded-lg skeleton-shimmer" />
        <ProductGridSkeleton count={4} />
      </div>
      <span className="sr-only">Loading...</span>
    </div>
  );
}

export function AccountHistorySkeleton() {
  return (
    <div role="status" aria-label="Loading account history" className="space-y-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="h-14 w-full rounded-xl border border-[#DCE5F0] bg-white px-4 flex items-center justify-between gap-4"
        >
          <div className="h-3.5 w-28 rounded skeleton-shimmer" />
          <div className="h-3.5 w-20 rounded skeleton-shimmer" />
          <div className="hidden sm:block h-3.5 w-24 rounded skeleton-shimmer" />
          <div className="h-3.5 w-16 rounded skeleton-shimmer" />
        </div>
      ))}
      <span className="sr-only">Loading...</span>
    </div>
  );
}
