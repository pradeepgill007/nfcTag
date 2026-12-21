export default function Loading() {
  return (
    <div
      role="status"
      className="flex flex-1 flex-col items-center justify-center gap-3 p-4 text-center"
    >
      <div
        aria-hidden
        className="size-10 animate-spin rounded-full border-4 border-primary border-t-transparent"
      />
      <p>Loading… the backend can take up to a minute to wake up.</p>
    </div>
  );
}
