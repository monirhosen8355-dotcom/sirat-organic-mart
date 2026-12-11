import { Link } from 'react-router-dom'
import { Star, Heart } from 'lucide-react'
import { useWishlist } from '../../lib/wishlist/useWishlist'
import type { Product } from '../../types'
import { getThumbnailUrl } from '../../lib/cloudinary/transform'
import { track } from '../../lib/analytics/track'
import Card from '../common/Card'
import Badge from '../common/Badge'
import { useBrandPath } from '../../lib/brand/BrandContext'

interface ProductCardProps {
  product: Product
}

const ProductCard = ({ product }: ProductCardProps) => {
  const productPath = useBrandPath(`/product/${product.slug}`)
  const { isFavorite, toggleFavorite } = useWishlist()
  const favorite = isFavorite(product.id)
  const isAffiliateProduct = product.type === 'affiliate' || Boolean(product.affiliateUrl)
  const affiliatePrice =
    typeof product.price === 'number' && Number.isFinite(product.price)
      ? product.price
      : undefined
  const affiliateOriginalPrice =
    typeof product.originalPrice === 'number' && Number.isFinite(product.originalPrice)
      ? product.originalPrice
      : undefined

  const handleToggleFavorite = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    toggleFavorite(product.id)
  }

  const hasAffiliateDiscount =
    isAffiliateProduct &&
    affiliatePrice !== undefined &&
    affiliateOriginalPrice !== undefined &&
    affiliateOriginalPrice > affiliatePrice
  const hasDiscount = isAffiliateProduct
    ? hasAffiliateDiscount
    : product.price !== undefined &&
      !!product.discountPrice &&
      product.discountPrice < product.price
  const displayPrice = isAffiliateProduct
    ? affiliatePrice
    : hasDiscount
      ? product.discountPrice
      : product.price
  const affiliateDiscountPercent =
    hasAffiliateDiscount && affiliatePrice !== undefined && affiliateOriginalPrice !== undefined
      ? Math.round(((affiliateOriginalPrice - affiliatePrice) / affiliateOriginalPrice) * 100)
      : 0
  const regularDiscountPercent =
    hasDiscount && !isAffiliateProduct && product.price !== undefined && product.discountPrice !== undefined
      ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
      : 0
  const discountPercent = isAffiliateProduct ? affiliateDiscountPercent : regularDiscountPercent
  const inStock = product.type === 'affiliate' || (product.stock ?? 0) > 0
  const displayRating =
    typeof product.rating === 'number' && Number.isFinite(product.rating)
      ? product.rating
      : 0
  const hasRating = displayRating > 0

  const card = (
    <Card hoverable padded={false} className="product-card overflow-hidden">
        <div className="relative aspect-square w-full overflow-hidden bg-[color:var(--color-natural-bg)] p-3">
          <img
            src={getThumbnailUrl(product.images[0] ?? '')}
            alt={product.name}
            loading="lazy"
            className="product-card-image h-full w-full rounded-card object-contain"
          />
          {hasDiscount && (
            <Badge variant="sale" className="absolute left-2 top-2">
              {discountPercent}% ছাড়
            </Badge>
          )}
          <button
            type="button"
            onClick={handleToggleFavorite}
            aria-label={favorite ? 'পছন্দের তালিকা থেকে সরান' : 'পছন্দের তালিকায় যোগ করুন'}
            className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 shadow-sm transition hover:scale-105"
          >
            <Heart
              className={`h-4 w-4 ${favorite ? 'fill-red-500 text-red-500' : 'text-gray-500'}`}
            />
          </button>
          {!inStock && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/70">
              <Badge variant="danger">স্টক শেষ</Badge>
            </div>
          )}
        </div>

        <div className="p-4">
          <h3 className="mb-1.5 line-clamp-2 text-base font-medium text-[color:var(--color-text-primary)]">
            {product.name}
          </h3>

          {hasRating && (
            <div className="mb-2 flex items-center gap-1">
              <div className="flex" aria-label={`${displayRating.toFixed(1)} এর মধ্যে ৫`}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-3.5 w-3.5 ${
                      i < Math.round(displayRating)
                        ? 'fill-amber-400 text-amber-400'
                        : 'fill-gray-200 text-gray-200'
                    }`}
                    aria-hidden="true"
                  />
                ))}
              </div>
              {product.reviewCount !== undefined &&
                (product.type === 'affiliate'
                  ? Number.isFinite(product.reviewCount)
                  : !!product.reviewCount) && (
                <span className="text-sm text-[color:var(--color-text-secondary)]">
                  ({product.reviewCount})
                </span>
              )}
            </div>
          )}

          {displayPrice !== undefined && (
            <div className="flex items-center gap-2">
              <span className="product-price text-lg font-semibold text-[color:var(--color-deep-green)]">
                {isAffiliateProduct
                  ? `৳${displayPrice}`
                  : `${product.priceCurrency ? `${product.priceCurrency} ` : '৳'}${displayPrice}`}
              </span>
              {isAffiliateProduct && hasAffiliateDiscount ? (
                <span className="text-sm text-[color:var(--color-text-secondary)] line-through">
                  ৳{affiliateOriginalPrice}
                </span>
              ) : hasDiscount ? (
                <span className="text-sm text-[color:var(--color-text-secondary)] line-through">
                  ৳{product.price}
                </span>
              ) : null}
            </div>
          )}
        </div>
      </Card>
  )

  if (product.type === 'affiliate' && product.affiliateUrl) {
    return (
      <a
        href={product.affiliateUrl}
        target="_blank"
        rel="noopener noreferrer sponsored"
        onClick={() => track('AffiliateClick', {
          content_ids: [product.id],
          content_name: product.name,
        })}
      >
        {card}
      </a>
    )
  }

  if (product.type === 'affiliate') return card

  return <Link to={productPath}>{card}</Link>
}

export default ProductCard