import heroImage from '../../assets/hero.png'
import { AppImage } from './AppImage.jsx'

export function HeroImage() {
  return (
    <AppImage
      alt="Campus Connect portal preview"
      className="h-full w-full object-contain"
      src={heroImage}
    />
  )
}
