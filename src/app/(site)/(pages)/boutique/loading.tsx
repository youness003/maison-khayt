export default function Loading() {
  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-24 pt-10 md:px-12 md:pt-16" aria-busy="true">
      <p className="text-[clamp(34px,4.4vw,56px)] font-semibold leading-[1.08] tracking-[-0.035em]">
        La collection
      </p>
      <p className="sr-only" role="status">
        Chargement
      </p>
      <div className="mt-8 grid gap-x-14 lg:mt-12 lg:grid-cols-[220px_1fr]">
        <div />
        <div className="grid grid-cols-2 gap-x-4 gap-y-14 md:grid-cols-3 md:gap-x-8">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i}>
              <div className="rod mx-auto w-[72%] max-w-[190px]" />
              <div className="mx-auto mt-8 h-[400px] w-[44%] animate-pulse rounded-sm bg-bar" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
