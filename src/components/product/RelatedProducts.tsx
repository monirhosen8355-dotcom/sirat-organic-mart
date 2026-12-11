import { useEffect, useState } from 'react'
import { getRelatedProducts } from '../../services/products/productService'
import type { Product } from '../../types'
import ProductCard from './ProductCard'
import { Skeleton } from '../common/Skeleton'
import { useBrand } from '../../lib/brand/BrandContext'

interface RelatedProductsProps {
  categoryId: string
  currentProductId: string
}

const RelatedProducts = ({ categoryId, currentProductId }: RelatedProductsProps) => {
  const brand = useBrand()
  const brandId = brand?.id ?? ''
  const [products, setProducts] = useState<Product[]>([])
  const [loadedBrandId, setLoadedBrandId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)

    getRelatedProducts(categoryId, currentProductId, 4, brandId)
      .then((results) => {
        if (!cancelled) {
          setProducts(results)
          setLoadedBrandId(brandId)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setProducts([])
          setLoadedBrandId(brandId)
          console.error('রিলেটেড প্রোডাক্ট লোড করতে সমস্যা:', err)
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [categoryId, currentProductId, brandId])

  if (isLoading || loadedBrandId !== brandId) {
    return (
      <div className="mt-10 border-t border-gray-200 pt-8">
        <h2 className="mb-4 text-lg font-semibold text-[color:var(--color-deep-green)]">
          সম্পর্কিত পণ্য
        </h2>
        <div className="flex gap-3 overflow-hidden">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="w-40 shrink-0 overflow-hidden rounded-card border border-gray-200 bg-white sm:w-48">
              <Skeleton className="aspect-square w-full rounded-none" />
              <div className="space-y-2 p-4">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (products.length === 0) return null

  return (
    <div className="mt-10 border-t border-gray-200 pt-8">
      <h2 className="mb-4 text-lg font-semibold text-[color:var(--color-deep-green)]">
        সম্পর্কিত পণ্য
      </h2>
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3">
        {products.map((product) => (
          <div key={product.id} className="w-40 shrink-0 snap-start sm:w-48">
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </div>
  )
}

export default RelatedProducts