export function EmptyState({ description, title }) {
  return (
    <div className="rounded-lg border border-dashed border-border bg-surface p-8 text-center">
      <h2 className="text-lg font-semibold text-brand">{title}</h2>
      {description ? <p className="mt-2 text-sm text-text-muted">{description}</p> : null}
    </div>
  )
}
