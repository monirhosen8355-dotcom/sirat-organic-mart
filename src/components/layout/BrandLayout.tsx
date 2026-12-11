import { useEffect, useState } from 'react'
import { Outlet, useMatch } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { RouteFallbackSkeleton } from '../common/Skeleton'
import { getBrandBySlug } from '../../services/brands/brandService'
import type { Brand } from '../../types'
import ComingSoon from '../../pages/public/ComingSoon'
import { BrandProvider } from '../../lib/brand/BrandContext'

const BrandLayout = () => {
  const brandMatch = useMatch({ path: '/brand/:brandSlug', end: false })
  const slug = brandMatch?.params.brandSlug
  const [brand, setBrand] = useState<Brand | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    if (!slug) {
      setBrand(null)
      setIsLoading(false)
      return
    }

    let cancelled = false
    setIsLoading(true)
    setHasError(false)
    setBrand(null)

    getBrandBySlug(slug)
      .then((result) => {
        if (!cancelled) setBrand(result)
      })
      .catch((error) => {
        if (!cancelled) {
          setHasError(true)
          console.error('Failed to load brand:', error)
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [slug])

  if (isLoading) return <RouteFallbackSkeleton />
  if (hasError) {
    return (
      <p className="flex min-h-[50vh] items-center justify-center px-4 text-center text-red-600">
        There was a problem loading this brand. Please try again.
      </p>
    )
  }
  if (!brand) return <ComingSoon pageName="Page not found (404)" />

  return (
    <BrandProvider brand={brand}>
      <Helmet>
        <title>{brand.name}</title>
      </Helmet>
      <Outlet />
    </BrandProvider>
  )
}

export default BrandLayout
