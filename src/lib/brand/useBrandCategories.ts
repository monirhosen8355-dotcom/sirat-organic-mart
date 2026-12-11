import { useEffect, useState } from 'react'
import { getActiveCategories } from '../../services/categories/categoryService'
import { getProducts } from '../../services/products/productService'
import type { Category } from '../../types'
import { useBrand } from './BrandContext'

interface BrandCategoriesState {
  brandId: string | null
  categories: Category[]
  isLoading: boolean
  error: Error | null
}

interface CachedBrandCategories {
  categories: Category[]
  expiresAt: number
}

const EMPTY_CATEGORIES: Category[] = []
const CACHE_DURATION_MS = 5 * 60 * 1000
const brandCategoriesCache = new Map<string, CachedBrandCategories>()
const brandCategoriesRequests = new Map<string, Promise<Category[]>>()

async function loadBrandCategories(brandId: string): Promise<Category[]> {
  const cached = brandCategoriesCache.get(brandId)
  if (cached && cached.expiresAt > Date.now()) return cached.categories

  const pendingRequest = brandCategoriesRequests.get(brandId)
  if (pendingRequest) return pendingRequest

  const request = (async () => {
    const activeCategories = await getActiveCategories()
    const matchingCategories = await Promise.all(
      activeCategories.map(async (category) => {
        const page = await getProducts({
          brandId,
          categoryId: category.id,
          pageSize: 1,
        })
        return page.products.length > 0 ? category : null
      })
    )
    const categories = matchingCategories.filter(
      (category): category is Category => category !== null
    )
    brandCategoriesCache.set(brandId, {
      categories,
      expiresAt: Date.now() + CACHE_DURATION_MS,
    })
    return categories
  })()

  brandCategoriesRequests.set(brandId, request)
  try {
    return await request
  } finally {
    brandCategoriesRequests.delete(brandId)
  }
}

export function useBrandCategories(mainCategories: Category[] = EMPTY_CATEGORIES) {
  const brand = useBrand()
  const brandId = brand?.id ?? null
  const [state, setState] = useState<BrandCategoriesState>({
    brandId: null,
    categories: EMPTY_CATEGORIES,
    isLoading: false,
    error: null,
  })

  useEffect(() => {
    if (!brandId) return

    let cancelled = false
    const cached = brandCategoriesCache.get(brandId)
    if (cached && cached.expiresAt > Date.now()) {
      setState({
        brandId,
        categories: cached.categories,
        isLoading: false,
        error: null,
      })
      return
    }

    setState({
      brandId,
      categories: EMPTY_CATEGORIES,
      isLoading: true,
      error: null,
    })

    loadBrandCategories(brandId)
      .then((categories) => {
        if (!cancelled) setState({ brandId, categories, isLoading: false, error: null })
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          const error = cause instanceof Error ? cause : new Error(String(cause))
          console.error('Failed to load brand categories:', error)
          setState({ brandId, categories: EMPTY_CATEGORIES, isLoading: false, error })
        }
      })

    return () => {
      cancelled = true
    }
  }, [brandId])

  if (!brandId) {
    return { categories: mainCategories, isLoading: false, error: null }
  }
  if (state.brandId !== brandId) {
    return { categories: EMPTY_CATEGORIES, isLoading: true, error: null }
  }
  return { categories: state.categories, isLoading: state.isLoading, error: state.error }
}
