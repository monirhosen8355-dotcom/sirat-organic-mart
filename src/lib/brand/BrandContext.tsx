import { createContext, useContext, useMemo, type ReactNode } from 'react'
import type { Brand } from '../../types'

interface BrandContextValue {
  brand: Brand | null
  basePath: string
}

const BrandContext = createContext<BrandContextValue>({ brand: null, basePath: '' })

export function BrandProvider({ brand, children }: { brand: Brand; children: ReactNode }) {
  const value = useMemo(
    () => ({ brand, basePath: `/brand/${brand.slug}` }),
    [brand]
  )

  return <BrandContext.Provider value={value}>{children}</BrandContext.Provider>
}

export function useBrand(): Brand | null {
  return useContext(BrandContext).brand
}

export function useBrandPath(path: string): string {
  const { brand, basePath } = useContext(BrandContext)
  if (!brand) return path
  if (path === basePath || path.startsWith(`${basePath}/`)) return path

  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return normalizedPath === '/' ? basePath : `${basePath}${normalizedPath}`
}
