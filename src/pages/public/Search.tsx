import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { Search as SearchIcon } from 'lucide-react'
import { searchProducts } from '../../services/products/productService'
import type { Product } from '../../types'
import ProductCard from '../../components/product/ProductCard'
import { ProductGridSkeleton } from '../../components/common/Skeleton'
import Input from '../../components/common/Input'
import { useBrand } from '../../lib/brand/BrandContext'

const Search = () => {
  const brand = useBrand()
  const brandId = brand?.id ?? ''
  const [searchParams, setSearchParams] = useSearchParams()
  const queryFromUrl = searchParams.get('q') ?? ''
  const [inputValue, setInputValue] = useState(queryFromUrl)
  const [products, setProducts] = useState<Product[]>([])
  const [loadedBrandId, setLoadedBrandId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setInputValue(queryFromUrl)

    if (!queryFromUrl.trim()) {
      setProducts([])
      setLoadedBrandId(brandId)
      return
    }

    let cancelled = false
    setIsLoading(true)
    setError(null)

    searchProducts(queryFromUrl, 20, brandId)
      .then((results) => {
        if (!cancelled) {
          setProducts(results)
          setLoadedBrandId(brandId)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError('There was a problem searching. Please try again.')
          console.error(err)
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [queryFromUrl, brandId])

  const visibleProducts = loadedBrandId === brandId ? products : []

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setSearchParams(inputValue.trim() ? { q: inputValue.trim() } : {})
  }

  return (
    <>
      <Helmet>
        <title>{brand ? brand.name : 'Search — Shoplexᴮᴰ'}</title>
      </Helmet>

      <div className="mx-auto max-w-7xl px-4 py-6">
        <form onSubmit={handleSubmit} className="mb-6 max-w-md">
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Search for products..."
          />
        </form>

        {!queryFromUrl.trim() && (
          <div className="flex flex-col items-center gap-3 py-16 text-center text-[color:var(--color-text-secondary)]">
            <SearchIcon className="h-10 w-10 opacity-40" />
            <p>Type above to search for products</p>
          </div>
        )}

        {queryFromUrl.trim() && isLoading && (
          <div className="py-4">
            <ProductGridSkeleton count={4} />
          </div>
        )}

        {queryFromUrl.trim() && !isLoading && error && (
          <p className="py-16 text-center text-red-600">{error}</p>
        )}

        {queryFromUrl.trim() && !isLoading && !error && visibleProducts.length === 0 && (
          <p className="py-16 text-center text-[color:var(--color-text-secondary)]">
            No products found.
          </p>
        )}

        {queryFromUrl.trim() && !isLoading && !error && visibleProducts.length > 0 && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {visibleProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </>
  )
}

const SearchTextInputForm = Search
export default SearchTextInputForm