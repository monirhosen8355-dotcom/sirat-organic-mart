import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { X } from 'lucide-react'
import type { CSSProperties } from 'react'
import type { Brand } from '../../types'
import BrandName from '../common/BrandName'
import XMark from './XMark'
import './BrandWheel.css'

interface BrandWheelProps {
  brands: Brand[]
  currentBrand: Brand | null
  onClose: () => void
}

const CARD_ENTER_DURATION_MS = 550
const ITEM_STAGGER_MS = 60
const ITEM_POP_DURATION_MS = 240
const CARD_CLOSE_DURATION_MS = 200

const BrandWheel = ({ brands, currentBrand, onClose }: BrandWheelProps) => {
  const navigate = useNavigate()
  const [isClosing, setIsClosing] = useState(false)
  const isClosingRef = useRef(false)
  const closeTimer = useRef<number | null>(null)
  const wheelBrands = Array.isArray(brands)
    ? brands.filter((brand): brand is Brand => Boolean(brand && typeof brand === 'object'))
    : []
  const currentBrandId = typeof currentBrand?.id === 'string' ? currentBrand.id : undefined
  const useList = wheelBrands.length > 10
  const rotationDelay =
    CARD_ENTER_DURATION_MS + wheelBrands.length * ITEM_STAGGER_MS + ITEM_POP_DURATION_MS

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
      if (closeTimer.current !== null) window.clearTimeout(closeTimer.current)
    }
  }, [])

  const beginClose = useCallback((destination?: string) => {
    if (isClosingRef.current) return
    isClosingRef.current = true
    setIsClosing(true)
    closeTimer.current = window.setTimeout(() => {
      onClose()
      if (destination !== undefined) navigate(destination)
    }, CARD_CLOSE_DURATION_MS)
  }, [navigate, onClose])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') beginClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [beginClose])

  const renderItem = (brand: Brand, index: number, list = false) => {
    const name = typeof brand?.name === 'string' ? brand.name : ''
    const slug = typeof brand?.slug === 'string' ? brand.slug.trim() : ''
    const logoUrl = typeof brand?.logoUrl === 'string' ? brand.logoUrl.trim() : ''
    const id = typeof brand?.id === 'string' && brand.id ? brand.id : `brand-${index}`
    const isCurrent = typeof brand?.id === 'string' && brand.id === currentBrandId
    const angle = -90 + (360 * index) / wheelBrands.length
    const radians = (angle * Math.PI) / 180
    const position: CSSProperties = {
      left: `${50 + Math.cos(radians) * 33}%`,
      top: `${50 + Math.sin(radians) * 33}%`,
    }

    return (
      <div
        className={list ? 'brand-wheel__list-cell' : 'brand-wheel__item'}
        key={id}
        style={list ? undefined : position}
      >
        <button
          type="button"
          onClick={() => beginClose(`/brand/${slug}`)}
          aria-label={name}
          aria-current={isCurrent ? 'page' : undefined}
          title={name}
          disabled={!slug}
          className={[
            'brand-wheel__entry',
            list ? 'brand-wheel__entry--list' : '',
            isCurrent ? 'brand-wheel__entry--current' : '',
          ].join(' ')}
          style={{ animationDelay: `${CARD_ENTER_DURATION_MS + index * ITEM_STAGGER_MS}ms` }}
        >
          <span
            className={[
              'brand-wheel__content',
              !list ? 'brand-wheel__content--counter' : '',
            ].join(' ')}
            style={!list ? { animationDelay: `${rotationDelay}ms` } : undefined}
          >
            <span className="brand-wheel__avatar" aria-hidden="true">
              {logoUrl ? (
                <img src={logoUrl} alt="" />
              ) : (
                <span>{name.trim().charAt(0).toUpperCase()}</span>
              )}
            </span>
            <span className="brand-wheel__name">{name}</span>
          </span>
        </button>
      </div>
    )
  }

  const mainSiteCenter = (
    <button
      type="button"
      id="brand-wheel-title"
      onClick={() => beginClose('/')}
      aria-label="Main site, ShopleX BD"
      title="Main brand"
      className={`brand-wheel__main-center${useList ? ' brand-wheel__main-center--list' : ''}`}
    >
      <span className="brand-wheel__main-site-name">
        <BrandName />
      </span>
      <span className="brand-wheel__main-site-label">Main brand</span>
    </button>
  )

  return (
    <div
      className={`brand-wheel-backdrop${isClosing ? ' brand-wheel-backdrop--closing' : ''}`}
      onClick={() => beginClose()}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="brand-wheel-title"
        className={[
          'brand-wheel-card',
          useList ? 'brand-wheel-card--list' : 'brand-wheel-card--wheel',
          isClosing ? 'brand-wheel-card--closing' : 'brand-wheel-card--enter',
        ].join(' ')}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => beginClose()}
          aria-label="Close brands"
          className="brand-wheel__close"
        >
          <X className="h-5 w-5" />
        </button>

        <XMark className="brand-wheel__watermark" />

        {useList ? (
          <>
            {currentBrand ? (
              mainSiteCenter
            ) : (
              <h2 id="brand-wheel-title" className="brand-wheel__title brand-wheel__title--list">
                Our Brands
              </h2>
            )}
            <div className="brand-wheel__grid">
              {wheelBrands.map((brand, index) => renderItem(brand, index, true))}
            </div>
          </>
        ) : (
          <>
            <div
              className="brand-wheel__rotator"
              style={{ animationDelay: `${rotationDelay}ms` }}
            >
              {wheelBrands.map((brand, index) => renderItem(brand, index))}
            </div>
            {currentBrand ? (
              mainSiteCenter
            ) : (
              <h2 id="brand-wheel-title" className="brand-wheel__title brand-wheel__title--center">
                Our Brands
              </h2>
            )}
          </>
        )}
      </section>
    </div>
  )
}

export default BrandWheel
