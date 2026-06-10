import { cn } from '../../lib/utils.js'

export function AppImage({ alt, className, fallbackClassName, src, ...props }) {
  if (!src) {
    return <div className={cn('bg-surface-muted', fallbackClassName, className)} />
  }

  return <img src={src} alt={alt} className={cn('object-cover', className)} {...props} />
}
