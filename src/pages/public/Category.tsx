import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import toast from 'react-hot-toast'
import { getProducts, type ProductPage } from '../../services/products/productService'
import { getCategoryBySlug } from '../../services/categories/categoryService'
import type { Product, Category as CategoryType } from '../../types'
import ProductCard from '../../components/product/ProductCard'
import { ProductGridSkeleton } from '../../components/common/Skeleton'
import Button from '../../components/common/Button'
import { useBrand, useBrandPath } from '../../lib/brand/BrandContext'
import { useBrandCategories } from '../../lib/brand/useBrandCategories'

const Category = () => {
  const brand = useBrand()
  const brandId = brand?.id ?? ''
  const shopPath = useBrandPath('/shop')
  const {
    categories: brandCategories,
    isLoading: isLoadingBrandCategories,
    error: brandCategoriesError,
  } = useBrandCategories()
  const { slug } = useParams<{ slug: string }>()
  const [category, setCategory] = useState<CategoryType | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [loadedBrandId, setLoadedBrandId] = useState<string | null>(null)
  const [lastDoc, setLastDoc] = useState<ProductPage['lastDoc']>(null)
  const [hasMore, setHasMore] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    if (!slug) return
    if (brand && isLoadingBrandCategories) {
      setIsLoading(true)
      setNotFound(false)
      return
    }

    let cancelled = false
    setIsLoading(true)
    setError(null)
    setNotFound(false)

    if (brand && brandCategoriesError) {
      setError("There was a problem loading this brand's categories. Please try again.")
      setIsLoading(false)
      return
    }

    async function load() {
      try {
        const cat = await getCategoryBySlug(slug!)
        if (cancelled) return

        if (!cat) {
          setNotFound(true)
          setIsLoading(false)
          return
        }
        if (brand && !brandCategories.some((brandCategory) => brandCategory.id === cat.id)) {
          setNotFound(true)
          setIsLoading(false)
          return
        }

        setCategory(cat)
        const page = await getProducts({ categoryId: cat.id, brandId })
        if (cancelled) return
        setProducts(page.products)
        setLoadedBrandId(brandId)
        setLastDoc(page.lastDoc)
        setHasMore(page.hasMore)
      } catch (err) {
        if (!cancelled) {
          setError('There was a problem loading the products. Please try again.')
          console.error(err)
        }
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [
    slug,
    brandId,
    brand,
    brandCategories,
    brandCategoriesError,
    isLoadingBrandCategories,
  ])

  const handleLoadMore = async () => {
    if (!category) return
    setIsLoadingMore(true)
    try {
      const page = await getProducts({ categoryId: category.id, startAfterDoc: lastDoc, brandId })
      setProducts((prev) => [...prev, ...page.products])
      setLoadedBrandId(brandId)
      setLastDoc(page.lastDoc)
      setHasMore(page.hasMore)
    } catch (err) {
      console.error(err)
      toast.error('More products could not be loaded. Please try again.')
    } finally {
      setIsLoadingMore(false)
    }
  }

  const visibleProducts = loadedBrandId === brandId ? products : []

  if (notFound) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-4 text-center">
        <p className="text-[color:var(--color-text-secondary)]">This category could not be found.</p>
        <Link to={shopPath} className="text-[color:var(--color-emerald)] underline">
          Return to Shop
        </Link>
      </div>
    )
  }

  return (
    <>
      <Helmet>
        <title>{brand ? brand.name : category ? `${category.name} — Shoplexᴮᴰ` : 'Category'}</title>
        {category?.name && (
          <meta name="description" content={`Browse all products in the ${category.name} category.`} />
        )}
      </Helmet>

      <div className="mx-auto max-w-7xl px-4 py-6">
        <h1 className="mb-4 text-xl font-semibold text-[color:var(--color-deep-green)]">
          {category?.name ?? '...'}
        </h1>

        {isLoading && (
          <div className="py-4">
            <ProductGridSkeleton count={4} />
          </div>
        )}

        {!isLoading && error && <p className="py-16 text-center text-red-600">{error}</p>}

        {!isLoading && !error && visibleProducts.length === 0 && (
          <p className="py-16 text-center text-[color:var(--color-text-secondary)]">
            No products were found in this category.
          </p>
        )}

        {!isLoading && !error && visibleProducts.length > 0 && (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {visibleProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            {hasMore && (
              <div className="mt-8 flex justify-center">
                <Button variant="outline" isLoading={isLoadingMore} onClick={handleLoadMore}>
                  Load more
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  )
}

export default Category