import { useRef, useState } from 'react'
import { getDetailImageUrl, getThumbnailUrl } from '../../lib/cloudinary/transform'

interface ImageGalleryProps {
  images: string[]
  productName: string
}

interface PointerPosition {
  x: number
  y: number
}

const MAX_ZOOM = 3
const formatIndex = new Intl.NumberFormat('bn-BD')

const ImageGallery = ({ images, productName }: ImageGalleryProps) => {
  const safeImages = images.filter(Boolean)
  const [activeIndex, setActiveIndex] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [zoomOrigin, setZoomOrigin] = useState<PointerPosition>({ x: 50, y: 50 })
  const pointers = useRef(new Map<number, PointerPosition>())
  const pinchStart = useRef<{ distance: number; zoom: number } | null>(null)
  const swipeStarts = useRef(new Map<number, PointerPosition>())

  const activeImage = safeImages[activeIndex]

  const updateZoomOrigin = (event: { clientX: number; clientY: number; currentTarget: HTMLDivElement }) => {
    const rect = event.currentTarget.getBoundingClientRect()
    setZoomOrigin({
      x: Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100)),
      y: Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100)),
    })
  }

  const getPointerDistance = () => {
    const [first, second] = [...pointers.current.values()]
    if (!first || !second) return 0
    return Math.hypot(second.x - first.x, second.y - first.y)
  }

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    swipeStarts.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    event.currentTarget.setPointerCapture(event.pointerId)

    if (pointers.current.size === 2) {
      pinchStart.current = { distance: getPointerDistance(), zoom }
    } else if (event.pointerType === 'touch') {
      updateZoomOrigin(event)
    }
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && !pointers.current.has(event.pointerId)) {
      updateZoomOrigin(event)
      setZoom(MAX_ZOOM)
      return
    }

    if (!pointers.current.has(event.pointerId)) return
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })

    if (pointers.current.size >= 2 && pinchStart.current) {
      const distance = getPointerDistance()
      if (distance > 0) {
        setZoom(Math.max(1, Math.min(MAX_ZOOM, pinchStart.current.zoom * (distance / pinchStart.current.distance))))
      }
      return
    }

    updateZoomOrigin(event)
    if (event.pointerType === 'mouse') setZoom(MAX_ZOOM)
  }

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = swipeStarts.current.get(event.pointerId)
    pointers.current.delete(event.pointerId)
    swipeStarts.current.delete(event.pointerId)
    pinchStart.current = null
    if (
      safeImages.length > 1 &&
      pointers.current.size === 0 &&
      event.pointerType === 'touch' &&
      zoom === 1 &&
      start
    ) {
      const deltaX = event.clientX - start.x
      const deltaY = event.clientY - start.y
      if (Math.abs(deltaX) > 50 && Math.abs(deltaY) < 80) {
        selectImage((activeIndex + (deltaX < 0 ? 1 : -1) + safeImages.length) % safeImages.length)
      }
    }
    if (pointers.current.size === 0 && event.pointerType === 'mouse') setZoom(1)
  }

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    event.preventDefault()
    updateZoomOrigin(event)
    setZoom((current) => Math.max(1, Math.min(MAX_ZOOM, current - event.deltaY * 0.0025)))
  }

  const selectImage = (index: number) => {
    setActiveIndex(index)
    setZoom(1)
    setZoomOrigin({ x: 50, y: 50 })
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        className="product-gallery relative aspect-square w-full touch-pan-y overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-[var(--theme-shadow-medium)] lg:aspect-square"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse') setZoom(1)
        }}
        onWheel={handleWheel}
        aria-label={`${productName} পণ্যের ছবি`}
      >
        {activeImage ? (
          <img
            src={getDetailImageUrl(activeImage)}
            alt={`${productName} ছবি ${formatIndex.format(activeIndex + 1)}`}
            width={800}
            height={800}
            loading="eager"
            fetchPriority="high"
            draggable={false}
            className="h-full w-full select-none object-contain transition-transform duration-150 ease-out"
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
            }}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-[color:var(--color-text-secondary)]">
            কোনো ছবি নেই
          </div>
        )}
      </div>

      {safeImages.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {safeImages.map((img, index) => (
            <button
              key={`${img}-${index}`}
              type="button"
              onClick={() => selectImage(index)}
              aria-label={`${productName} ছবি ${formatIndex.format(index + 1)} দেখুন`}
              aria-pressed={index === activeIndex}
              className={[
                'relative aspect-square w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-white transition-all duration-200 sm:w-20',
                index === activeIndex
                  ? 'border-[color:var(--color-emerald)] shadow-md shadow-emerald-100'
                  : 'border-gray-200 opacity-80 hover:border-emerald-200 hover:opacity-100',
              ].join(' ')}
            >
              <img
                src={getThumbnailUrl(img)}
                alt={`${productName} ছোট ছবি ${formatIndex.format(index + 1)}`}
                width={128}
                height={128}
                loading="lazy"
                className="h-full w-full object-contain p-1"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default ImageGallery