import { useEffect, useState } from 'react'

export function AvatarImage({ name = 'Campus User', photo }) {
  const [imgError, setImgError] = useState(false)

  useEffect(() => {
    setImgError(false)
  }, [photo])

  const initials = name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const showImage = photo && !imgError

  return (
    <div className="grid size-10 place-items-center rounded-full border border-accent/40 bg-surface-muted text-sm font-bold text-brand overflow-hidden">
      {showImage ? (
        <img
          src={photo}
          alt={name}
          className="size-full object-cover"
          onError={() => setImgError(true)}
        />
      ) : (
        initials
      )}
    </div>
  )
}
