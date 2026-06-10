export function LoadingSpinner() {
  return (
    <div className="flex items-center gap-3 text-sm font-medium text-text-muted">
      <span className="size-4 animate-spin rounded-full border-2 border-border border-t-brand" />
      Loading...
    </div>
  )
}
