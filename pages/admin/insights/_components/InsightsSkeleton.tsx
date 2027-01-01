const Block = ({ className }: { className: string }) => (
  <div className={`rounded-2xl border border-gray-100 bg-white p-5 shadow-sm ${className}`}>
    <div className="h-4 w-1/3 rounded bg-gray-100 motion-safe:animate-pulse" />
    <div className="mt-4 h-8 w-1/2 rounded bg-gray-100 motion-safe:animate-pulse" />
  </div>
);

// Heights match the loaded cards, so the page does not jump.
const InsightsSkeleton = () => (
  <div role="status" className="flex flex-col gap-4">
    <span className="sr-only">Loading the numbers</span>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {[0, 1, 2, 3, 4].map((i) => (
        <Block key={i} className="h-[148px]" />
      ))}
    </div>
    <Block className="h-[420px]" />
    <Block className="h-[600px]" />
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Block className="h-[360px]" />
      <Block className="h-[360px]" />
    </div>
    <Block className="h-[240px]" />
  </div>
);

export default InsightsSkeleton;
