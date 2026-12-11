import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import {
  ShoppingCart,
  Zap,
  Star,
  PackageCheck,
  ExternalLink,
  MessageCircle,
  Phone,
  ShieldCheck,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { getProductBySlug } from '../../services/products/productService'
import { getApprovedReviews, submitReview } from '../../services/reviews/reviewService'
import type { Product, Review, SiteFooterSettings } from '../../types'
import { useCartStore } from '../../store/cartStore'
import { useAuthStore } from '../../store/authStore'
import ImageGallery from '../../components/product/ImageGallery'
import QuantitySelector from '../../components/product/QuantitySelector'
import RelatedProducts from '../../components/product/RelatedProducts'
import ReviewList from '../../components/common/ReviewList'
import ReviewForm from '../../components/common/ReviewForm'
import Button from '../../components/common/Button'
import Badge from '../../components/common/Badge'
import { ProductDetailSkeleton } from '../../components/common/Skeleton'
import { track } from '../../lib/analytics/track'
import { DEFAULT_FOOTER_SETTINGS, getFooterSettings } from '../../services/settings/metaPixelSettingsService'
import { useBrand, useBrandPath } from '../../lib/brand/BrandContext'

const ProductDetail = () => {
  const brand = useBrand()
  const brandId = brand?.id ?? ''
  const shopPath = useBrandPath('/shop')
  const returnsPath = useBrandPath('/returns-refunds')
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const addItem = useCartStore((state) => state.addItem)
  const { user } = useAuthStore()

  const [product, setProduct] = useState<Product | null>(null)
  const [loadedBrandId, setLoadedBrandId] = useState<string | null>(null)
  const [reviews, setReviews] = useState<Review[]>([])
  const [quantity, setQuantity] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [showStickyActions, setShowStickyActions] = useState(false)
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [footerSettings, setFooterSettings] = useState<SiteFooterSettings>(DEFAULT_FOOTER_SETTINGS)
  const actionsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelled = false
    getFooterSettings()
      .then((settings) => {
        if (!cancelled) setFooterSettings(settings)
      })
      .catch((err) => console.error('যোগাযোগের তথ্য লোড করতে সমস্যা হয়েছে:', err))

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!slug) return
    let cancelled = false
    setIsLoading(true)
    setError(null)
    setNotFound(false)
    setQuantity(1)

    getProductBySlug(slug, brandId)
      .then(async (p) => {
        if (cancelled) return
        if (!p) {
          setNotFound(true)
          setLoadedBrandId(brandId)
          return
        }
        setProduct(p)
        setLoadedBrandId(brandId)
        track('ViewContent', {
          content_ids: [p.id],
          content_name: p.name,
          ...(p.price !== undefined
            ? { value: p.discountPrice ?? p.price, currency: p.priceCurrency ?? 'BDT' }
            : {}),
        })
        const productReviews = await getApprovedReviews(p.id)
        if (!cancelled) setReviews(productReviews)
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadedBrandId(brandId)
          setError('পণ্য লোড করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।')
          console.error(err)
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [slug, brandId])

  useEffect(() => {
    const actionsElement = actionsRef.current
    if (!actionsElement) return

    const updateStickyVisibility = () => {
      const bounds = actionsElement.getBoundingClientRect()
      const isOriginalActionsVisible =
        bounds.bottom > 0 && bounds.top < window.innerHeight

      setShowStickyActions(!isOriginalActionsVisible)
    }

    updateStickyVisibility()
    window.addEventListener('scroll', updateStickyVisibility, { passive: true })
    window.addEventListener('resize', updateStickyVisibility)

    return () => {
      window.removeEventListener('scroll', updateStickyVisibility)
      window.removeEventListener('resize', updateStickyVisibility)
    }
  }, [product])

  const featureList = useMemo(() => {
    if (!product) return []

    const rawText = product.fullDescription || product.shortDescription
    const lines = rawText
      .split(/\r?\n|[•\u2022]/)
      .map((line) => line.replace(/^[\s\-*>]+/, '').trim())
      .filter((line) => line.length > 2)

    if (lines.length > 1 || /[\r\n•\u2022]/.test(rawText)) {
      return lines.slice(0, 4)
    }

    return (product.shortDescription || rawText)
      .split(/[।.!?]\s+/)
      .map((line) => line.trim())
      .filter((line) => line.length > 2)
      .slice(0, 4)
  }, [product])

  const handleReviewSubmit = async (rating: number, comment: string) => {
    if (!product) return
    if (!user) {
      toast.error('রিভিউ দিতে লগইন করুন')
      navigate('/login')
      return
    }
    await submitReview(product.id, {
      userId: user.uid,
      userName: user.displayName || 'ক্রেতা',
      rating,
      comment,
    })
  }

  if (isLoading || loadedBrandId !== brandId) {
    return <ProductDetailSkeleton />
  }

  if (notFound || !product) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-4 text-center">
        <p className="text-[color:var(--color-text-secondary)]">পণ্যটি খুঁজে পাওয়া যায়নি।</p>
        <Link to={shopPath} className="text-[color:var(--color-emerald)] underline">
          দোকানে ফিরে যান
        </Link>
      </div>
    )
  }

  if (error) {
    return <p className="py-16 text-center text-red-600">পণ্য লোড করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।</p>
  }

  const hasDiscount =
    product.type === 'affiliate'
      ? product.price !== undefined &&
        product.originalPrice !== undefined &&
        product.originalPrice > product.price
      : product.price !== undefined &&
        !!product.discountPrice &&
        product.discountPrice < product.price
  const displayPrice = product.type === 'affiliate'
    ? product.price
    : hasDiscount ? product.discountPrice : product.price
  const oldPrice = product.type === 'affiliate' ? product.originalPrice : product.price
  const discountPercent = hasDiscount && displayPrice !== undefined && oldPrice !== undefined
    ? Math.round(((oldPrice - displayPrice) / oldPrice) * 100)
    : 0
  const inStock = product.type === 'affiliate' || (product.stock ?? 0) > 0
  const formatPrice = (price: number) =>
    `৳${new Intl.NumberFormat('bn-BD', { maximumFractionDigits: 2 }).format(price)}`
  const reviewAverage = reviews.length > 0
    ? reviews.reduce((total, review) => total + review.rating, 0) / reviews.length
    : product.rating ?? 0
  const phoneNumber = footerSettings.phone.replace(/[^\d+]/g, '')

  const handleAffiliateClick = () => {
    if (!product.affiliateUrl) return
    track('AffiliateClick', {
      content_ids: [product.id],
      content_name: product.name,
    })
  }

  const buildCartItem = () => ({
    productId: product.id,
    brandId: product.brandId ?? '',
    brandName: brand?.name ?? '',
    productType: product.type ?? 'normal',
    name: product.name,
    image: product.images[0] ?? '',
    price: displayPrice ?? 0,
    quantity,
    stock: product.stock ?? 0,
  })

  const handleAddToCart = () => {
    if (product.type === 'affiliate' || !inStock || displayPrice === undefined) return
    addItem(buildCartItem())
    track('AddToCart', {
      content_ids: [product.id],
      content_name: product.name,
      value: displayPrice * quantity,
      currency: 'BDT',
    })
    toast.success('কার্টে যোগ হয়েছে')
  }

  const handleBuyNow = () => {
    if (product.type === 'affiliate' || !inStock || displayPrice === undefined) return
    addItem(buildCartItem())
    track('AddToCart', {
      content_ids: [product.id],
      content_name: product.name,
      value: displayPrice * quantity,
      currency: 'BDT',
    })
    navigate('/checkout')
  }

  return (
    <>
      <Helmet>
        <title>{brand ? brand.name : `${product.seoTitle || product.name} — Shoplexᴮᴰ`}</title>
        <meta
          name="description"
          content={product.seoDescription || product.shortDescription}
        />
        <meta property="og:title" content={product.name} />
        <meta property="og:description" content={product.shortDescription} />
        {product.images[0] && <meta property="og:image" content={product.images[0]} />}
      </Helmet>

      <div className="mx-auto max-w-7xl px-4 pb-28 pt-4 md:py-8">
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white p-3 shadow-sm sm:p-5 md:rounded-3xl md:p-7">
          <div className="grid gap-5 md:gap-8 lg:grid-cols-[1fr_0.9fr]">
            <ImageGallery
              images={product.images}
              productName={product.name}
            />

            <div className="flex flex-col justify-center">
              <h1 className="mb-3 text-2xl font-semibold tracking-[-0.03em] text-[color:var(--color-deep-green)] md:text-4xl">
                {product.name}
              </h1>

              {displayPrice !== undefined && (
                <div className="mb-3 flex flex-wrap items-center gap-2.5">
                  <span className="text-3xl font-bold tracking-[-0.04em] text-[color:var(--color-deep-green)] md:text-4xl">
                    {formatPrice(displayPrice)}
                  </span>
                  {hasDiscount && oldPrice !== undefined && (
                    <>
                      <span className="text-base text-[color:var(--color-text-secondary)] line-through">
                        {formatPrice(oldPrice)}
                      </span>
                      <span className="rounded-full bg-red-50 px-2.5 py-1 text-sm font-semibold text-red-600">
                        {new Intl.NumberFormat('bn-BD').format(discountPercent)}% ছাড়
                      </span>
                    </>
                  )}
                </div>
              )}

              {product.type !== 'affiliate' && (
                <div className="mb-4">
                  {inStock ? (
                    <Badge variant="success">স্টকে আছে</Badge>
                  ) : (
                    <Badge variant="danger">স্টক শেষ</Badge>
                  )}
                </div>
              )}

              {featureList.length > 0 && (
                <ul className="mb-5 grid gap-2">
                  {featureList.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-sm leading-6 text-[color:var(--color-text-primary)]">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[color:var(--color-emerald)]" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              )}

              {product.type === 'affiliate' ? (
                <div ref={actionsRef} className="flex flex-col gap-3">
                  {product.affiliateUrl ? (
                    <a
                      href={product.affiliateUrl}
                      target="_blank"
                      rel="sponsored nofollow noopener noreferrer"
                      onClick={handleAffiliateClick}
                      className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-button bg-[color:var(--color-emerald)] px-6 text-lg font-medium text-white shadow-sm transition-all duration-200 hover:bg-[color:var(--color-deep-green)] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-emerald)] focus-visible:ring-offset-2"
                    >
                      <ExternalLink className="h-5 w-5" aria-hidden="true" />
                      <span>অংশীদার সাইটে কিনুন</span>
                    </a>
                  ) : (
                    <p className="text-sm text-red-600">অংশীদার সাইটের লিংকটি পাওয়া যাচ্ছে না।</p>
                  )}
                </div>
              ) : (
                <>
                  <div className="mb-4 flex flex-wrap items-center gap-3">
                    <span className="text-sm font-medium text-[color:var(--color-text-primary)]">পরিমাণ</span>
                    <QuantitySelector
                      quantity={quantity}
                      onChange={setQuantity}
                      max={product.stock || 1}
                    />
                  </div>

                  <div ref={actionsRef} className="flex items-center gap-2">
                    <Button
                      variant="primary"
                      size="lg"
                      fullWidth
                      className="min-w-0 flex-1"
                      disabled={!inStock}
                      leftIcon={<Zap className="h-5 w-5" />}
                      onClick={handleBuyNow}
                    >
                      অর্ডার করুন
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={!inStock}
                      leftIcon={<ShoppingCart className="h-4 w-4" />}
                      className="shrink-0 whitespace-nowrap px-2 text-xs"
                      onClick={handleAddToCart}
                    >
                      কার্টে যোগ করুন
                    </Button>
                  </div>
                </>
              )}

              <div className="mt-5 grid grid-cols-2 gap-2 border-t border-gray-100 pt-4 text-xs sm:grid-cols-4 sm:text-sm">
                <div className="col-span-2 flex items-center gap-2 text-[color:var(--color-text-secondary)] sm:col-span-1">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[color:var(--theme-muted-text)]" />
                  ক্যাশ অন ডেলিভারি
                </div>
                <Link to={returnsPath} className="flex items-center gap-2 text-[color:var(--color-text-secondary)] hover:text-[color:var(--color-emerald)]">
                  ফেরতের নিয়ম
                </Link>
                {footerSettings.whatsapp && (
                  <a
                    href={footerSettings.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-[color:var(--color-text-secondary)] hover:text-[color:var(--color-emerald)]"
                  >
                    <MessageCircle className="h-4 w-4 text-[color:var(--theme-muted-text)]" />
                    হোয়াটসঅ্যাপ
                  </a>
                )}
                <a href={`tel:${phoneNumber}`} className="flex items-center gap-2 text-[color:var(--color-text-secondary)] hover:text-[color:var(--color-emerald)]">
                  <Phone className="h-4 w-4" />
                  ফোন করুন
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-gray-200 bg-white px-4 shadow-sm">
          <details className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between py-4 font-semibold text-[color:var(--color-deep-green)]">
              <span className="flex items-center gap-2">
                <PackageCheck className="h-5 w-5 text-[color:var(--theme-muted-text)]" />
                বিস্তারিত
              </span>
              <span className="text-xl text-[color:var(--color-text-secondary)] transition-transform group-open:rotate-45">+</span>
            </summary>
            <div className="product-description whitespace-pre-line border-t border-gray-100 py-4 text-sm leading-7 text-[color:var(--theme-text)]">
              {product.fullDescription || product.shortDescription}
            </div>
          </details>
          {product.type !== 'affiliate' && (
            <p className="border-t border-gray-100 py-2 text-xs text-gray-400">SKU: {product.sku}</p>
          )}
        </div>

        <div className="mt-5 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold text-[color:var(--color-deep-green)]">রিভিউ</h2>
            {reviews.length > 0 && (
              <div className="flex items-center gap-2 text-sm">
                <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                  <Star className="h-4 w-4 fill-current" />
                  {new Intl.NumberFormat('bn-BD', { maximumFractionDigits: 1 }).format(reviewAverage)}
                </span>
                <span className="text-[color:var(--color-text-secondary)]">
                  ({new Intl.NumberFormat('bn-BD').format(reviews.length)}টি)
                </span>
              </div>
            )}
          </div>

          {reviews.length === 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[color:var(--color-text-secondary)]">এখনো কোনো রিভিউ নেই</p>
              {!showReviewForm && (
                <button
                  type="button"
                  onClick={() => setShowReviewForm(true)}
                  className="rounded-lg border border-emerald-200 px-3 py-2 text-sm font-medium text-[color:var(--color-deep-green)] hover:bg-emerald-50"
                >
                  রিভিউ লিখুন
                </button>
              )}
            </div>
          ) : (
            <>
              <ReviewList reviews={reviews} />
              {!showReviewForm && (
                <button
                  type="button"
                  onClick={() => setShowReviewForm(true)}
                  className="mt-4 rounded-lg border border-emerald-200 px-3 py-2 text-sm font-medium text-[color:var(--color-deep-green)] hover:bg-emerald-50"
                >
                  রিভিউ লিখুন
                </button>
              )}
            </>
          )}
          {showReviewForm && (
            <div className="mt-4">
              <ReviewForm onSubmit={handleReviewSubmit} />
            </div>
          )}
        </div>

        <div className="mt-10">
          <RelatedProducts categoryId={product.categoryId} currentProductId={product.id} />
        </div>
      </div>

      {showStickyActions && (
        <div className="fixed inset-x-0 bottom-16 z-50 border-t border-gray-100 bg-white/95 px-3 py-2 shadow-[var(--theme-shadow-medium)] backdrop-blur md:hidden">
          <div className="mx-auto max-w-7xl pb-[env(safe-area-inset-bottom)]">
            {product.type === 'affiliate' ? (
              product.affiliateUrl && (
                <a
                  href={product.affiliateUrl}
                  target="_blank"
                  rel="sponsored nofollow noopener noreferrer"
                  onClick={handleAffiliateClick}
                  className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-button bg-[color:var(--color-emerald)] px-3 text-sm font-medium text-white shadow-sm transition-all duration-200 hover:bg-[color:var(--color-deep-green)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-emerald)] focus-visible:ring-offset-2"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  <span>অংশীদার সাইটে কিনুন</span>
                </a>
              )
            ) : (
              <Button
                variant="primary"
                size="md"
                fullWidth
                disabled={!inStock}
                leftIcon={<Zap className="h-5 w-5" />}
                onClick={handleBuyNow}
              >
                অর্ডার করুন
              </Button>
            )}
          </div>
        </div>
      )}
    </>
  )
}

export default ProductDetail