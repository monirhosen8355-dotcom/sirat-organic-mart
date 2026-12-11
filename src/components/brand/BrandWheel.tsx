import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { X } from 'lucide-react'
import type { CSSProperties } from 'react'
import type { Brand } from '../../types'
import './BrandWheel.css'

interface BrandWheelProps {
  brands: Brand[]
  onClose: () => void
}

const BrandWheel = ({ brands, onClose }: BrandWheelProps) => {
  const navigate = useNavigate()
  const useList = brands.length > 10

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])

  const visitBrand = (brand: Brand) => {
    onClose()
    navigate(`/brand/${brand.slug}`)
  }

  return (
    <div className="brand-wheel-backdrop" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="brand-wheel-title"
        className={`brand-wheel${useList ? ' brand-wheel--list' : ''}`}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close brands"
          className="brand-wheel__close"
        >
          <X className="h-5 w-5" />
        </button>

        {useList ? (
          <>
            <h2 id="brand-wheel-title" className="brand-wheel__list-title">
              Our Brands
            </h2>
            <div className="brand-wheel__grid">
              {brands.map((brand) => (
                <button
                  type="button"
                  key={brand.id}
                  onClick={() => visitBrand(brand)}
                  className="brand-wheel__list-item"
                >
                  {brand.logoUrl && (
                    <img src={brand.logoUrl} alt="" className="brand-wheel__logo" />
                  )}
                  <span>{brand.name}</span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="brand-wheel__rotator" aria-label="Available brands">
              {brands.map((brand, index) => {
                const angle = -90 + (360 * index) / brands.length
                const radians = (angle * Math.PI) / 180
                const position: CSSProperties = {
                  left: `${50 + Math.cos(radians) * 38}%`,
                  top: `${50 + Math.sin(radians) * 38}%`,
                }

                return (
                  <div className="brand-wheel__item" key={brand.id} style={position}>
                    <button
                      type="button"
                      onClick={() => visitBrand(brand)}
                      title={brand.name}
                      className="brand-wheel__label"
                    >
                      {brand.logoUrl && (
                        <img src={brand.logoUrl} alt="" className="brand-wheel__logo" />
                      )}
                      <span>{brand.name}</span>
                    </button>
                  </div>
                )
              })}
            </div>
            <h2 id="brand-wheel-title" className="brand-wheel__center-title">
              Our Brands
            </h2>
          </>
        )}
      </section>
    </div>
  )
}

export default BrandWheel
