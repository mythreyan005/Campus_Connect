import { cn } from '../../lib/utils.js'

const variants = {
  primary:
    'border border-transparent bg-brand !text-white hover:bg-brand-hover hover:!text-white',
  secondary:
    'border border-border bg-surface text-brand hover:bg-surface-muted hover:text-brand',
  ghost: 'border border-transparent text-brand hover:bg-surface-muted hover:text-brand',
}

export function Button({
  as: Component = 'button',
  className,
  variant = 'primary',
  ...props
}) {
  const isLink = Component !== 'button'

  return (
    <Component
      className={cn(
        'inline-flex min-h-10 items-center justify-center rounded-md px-4 text-sm font-semibold transition-colors',
        isLink && 'no-underline',
        variants[variant],
        className,
      )}
      {...props}
    />
  )
}
