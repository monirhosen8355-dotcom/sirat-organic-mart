import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { X } from 'lucide-react'
import type { CSSProperties } from 'react'
import type { Brand } from '../../types'
import BrandName from '../common/BrandName'
import './BrandWheel.css'

interface BrandWheelProps {
  brands: Brand[]
  currentBrand: Brand | null
  onClose: () => void
}

type WheelItem =
  | {
      id: 'main-shop'
      isMainShop: true
      isCurrent: false
      brand: null
    }
  | {
      id: string
      isMainShop: false
      isCurrent: boolean
      brand: Brand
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
  const useList = brands.length > 10
  const wheelItems: WheelItem[] = [
    ...(currentBrand
      ? [{ id: 'main-shop' as const, isMainShop: true as const, isCurrent: false as const, brand: null }]
      : []),
    ...brands.map((brand) => ({
      id: brand.id,
      isMainShop: false as const,
      isCurrent: brand.id === currentBrand?.id,
      brand,
    })),
  ]
  const rotationDelay = CARD_ENTER_DURATION_MS + wheelItems.length * ITEM_STAGGER_MS + ITEM_POP_DURATION_MS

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

  const renderItem = (item: WheelItem, index: number, list = false) => {
    const name = item.isMainShop ? 'Main shop' : item.brand.name
    const destination = item.isMainShop ? '/' : `/brand/${item.brand.slug}`
    const angle = -90 + (360 * index) / wheelItems.length
    const radians = (angle * Math.PI) / 180
    const position: CSSProperties = {
      left: `${50 + Math.cos(radians) * 33}%`,
      top: `${50 + Math.sin(radians) * 33}%`,
    }

    return (
      <div
        className={list ? 'brand-wheel__list-cell' : 'brand-wheel__item'}
        key={item.id}
        style={list ? undefined : position}
      >
        <button
          type="button"
          onClick={() => beginClose(destination)}
          aria-label={item.isMainShop ? 'Main shop, ShopleX BD' : item.brand.name}
          aria-current={item.isCurrent ? 'page' : undefined}
          title={name}
          className={[
            'brand-wheel__entry',
            list ? 'brand-wheel__entry--list' : '',
            item.isCurrent ? 'brand-wheel__entry--current' : '',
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
              {item.isMainShop ? (
                <Store className="h-6 w-6" />
              ) : item.brand.logoUrl ? (
                <img src={item.brand.logoUrl} alt="" />
              ) : (
                <span>{item.brand.name.trim().charAt(0).toUpperCase() || '?'}</span>
              )}
            </span>
            {item.isMainShop ? (
              <span className="brand-wheel__name brand-wheel__name--main">
                <span>Main shop</span>
                <span className="brand-wheel__main-wordmark"><BrandName /></span>
              </span>
            ) : (
              <span className="brand-wheel__name">{item.brand.name}</span>
            )}
          </span>
        </button>
      </div>
    )
  }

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

        {useList ? (
          <>
            <h2 id="brand-wheel-title" className="brand-wheel__title brand-wheel__title--list">
              Our Brands
            </h2>
            <div className="brand-wheel__grid">
              {wheelItems.map((item, index) => renderItem(item, index, true))}
            </div>
          </>
        ) : (
          <>
            <div
              className="brand-wheel__rotator"
              style={{ animationDelay: `${rotationDelay}ms` }}
            >
              {wheelItems.map((item, index) => renderItem(item, index))}
            </div>
            <h2 id="brand-wheel-title" className="brand-wheel__title brand-wheel__title--center">
              Our Brands
            </h2>
          </>
        )}
      </section>
    </div>
  )
}

export default BrandWheel
