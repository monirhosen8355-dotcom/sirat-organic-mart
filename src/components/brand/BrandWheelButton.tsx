import { useCallback, useEffect, useState } from 'react'
import { Store } from 'lucide-react'
import toast from 'react-hot-toast'
import { getActiveBrands } from '../../services/brands/brandService'
import type { Brand } from '../../types'
import { useBrand } from '../../lib/brand/BrandContext'
import BrandWheel from './BrandWheel'

const BRANDS_CACHE_DURATION_MS = 5 * 60 * 1000

let cachedBrands: Brand[] | null = null
let brandsCachedAt = 0
let brandsRequest: Promise<Brand[]> | null = null

function loadActiveBrands(): Promise<Brand[]> {
  if (cachedBrands && Date.now() - brandsCachedAt < BRANDS_CACHE_DURATION_MS) {
    return Promise.resolve(cachedBrands)
  }
  if (brandsRequest) return brandsRequest

  brandsRequest = getActiveBrands()
    .then((brands) => {
      cachedBrands = brands
      brandsCachedAt = Date.now()
      return brands
    })
    .finally(() => {
      brandsRequest = null
    })

  return brandsRequest
}

const BrandWheelButton = () => {
  const currentBrand = useBrand()
  const [brands, setBrands] = useState<Brand[]>([])
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    let isMounted = true

    loadActiveBrands()
      .then((activeBrands) => {
        if (isMounted) setBrands(activeBrands)
      })
      .catch((error) => {
        console.error('Failed to load active brands:', error)
        if (isMounted) toast.error('Unable to load brands right now.')
      })

    return () => {
      isMounted = false
    }
  }, [])

  const closeWheel = useCallback(() => setIsOpen(false), [])

  if (brands.length === 0) return null

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Brands"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        title="Brands"
        className="brand-wheel-trigger fixed z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[color:var(--color-emerald)] text-white shadow-lg transition hover:scale-[1.02] hover:shadow-xl md:h-16 md:w-16"
      >
        <Store className="h-6 w-6 md:h-7 md:w-7" aria-hidden="true" />
      </button>
      {isOpen && (
        <BrandWheel
          brands={brands}
          currentBrand={currentBrand}
          onClose={closeWheel}
        />
      )}
    </>
  )
}

export default BrandWheelButton
