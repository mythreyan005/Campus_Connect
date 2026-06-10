import { cn } from '../../lib/utils.js'

export function Card({ className, ...props }) {
  return (
    <section
      className={cn(
        'rounded-md border border-border bg-surface p-5 shadow-[0_12px_30px_rgba(23,50,77,0.08)]',
        className,
      )}
      {...props}
    />
  )
}
