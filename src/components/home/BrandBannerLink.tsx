import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useBrandPath } from '../../lib/brand/BrandContext'

interface BrandBannerLinkProps {
  to: string
  className?: string
  children: ReactNode
}

const GLOBAL_PATHS = [
  '/cart',
  '/checkout',
  '/login',
  '/register',
  '/forgot-password',
  '/account',
  '/order-tracking',
  '/order-confirmation',
]

const BrandBannerLink = ({ to, className, children }: BrandBannerLinkProps) => {
  const brandPath = useBrandPath(to)
  const pathWithoutQuery = to.split('?')[0]
  const isGlobalPath = GLOBAL_PATHS.some(
    (path) => pathWithoutQuery === path || pathWithoutQuery.startsWith(`${path}/`)
  )

  return (
    <Link to={isGlobalPath ? to : brandPath} className={className}>
      {children}
    </Link>
  )
}

export default BrandBannerLink
