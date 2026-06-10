import { APP_NAME } from '../../lib/constants.js'

export function LogoImage({ variant = 'default' }) {
  const isLight = variant === 'light'

  return (
    <div className="flex items-center gap-3">
      <div
        className={
          isLight
            ? 'grid size-10 place-items-center rounded-md border border-accent/60 bg-brand-light text-lg font-black text-brand shadow-sm'
            : 'grid size-10 place-items-center rounded-md border border-accent/50 bg-brand text-lg font-black text-brand-light shadow-sm'
        }
      >
        CC
      </div>
      <span className={isLight ? 'text-lg font-bold text-brand-light' : 'text-lg font-bold text-brand'}>
        {APP_NAME}
      </span>
    </div>
  )
}
