export default function Loading() {
  return (
    <div aria-busy="true">
      <p className="sr-only" role="status">
        Chargement
      </p>
      <div className="h-10 w-56 animate-pulse rounded-sm bg-bar" />
      <div className="mt-8 h-72 animate-pulse rounded-md bg-bar" />
    </div>
  );
}
