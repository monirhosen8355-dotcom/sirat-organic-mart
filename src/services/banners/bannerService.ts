import {
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
} from 'firebase/firestore'
import { db } from '../../lib/firebase/config'
import type { HomeBanner, Product } from '../../types'
import { getProductById } from '../products/productService'
import { getCategoryById } from '../categories/categoryService'

const BANNERS_COLLECTION = 'homeBanners'

export function isInternalBannerPath(value: string): boolean {
  const path = value.trim()
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\') || path.includes('://')) {
    return false
  }

  try {
    return new URL(path, window.location.origin).origin === window.location.origin
  } catch {
    return false
  }
}

async function getBannerProduct(id: string): Promise<Product | null> {
  const product = await getProductById(id)
  if (!product || !product.active || (product.type !== 'affiliate' && (product.stock ?? 0) <= 0)) {
    return null
  }
  return product
}

function matchesBrand(banner: HomeBanner, brandId: string): boolean {
  return brandId ? banner.brandId === brandId : !banner.brandId
}

export async function resolveBannerLinks(
  banners: HomeBanner[],
  brandId = ''
): Promise<HomeBanner[]> {
  return Promise.all(
    banners.filter((banner) => matchesBrand(banner, brandId)).map(async (banner) => {
      if (banner.linkTargetType === 'product') {
        if (!banner.linkTargetId) return { ...banner, linkUrl: undefined }
        try {
          const product = await getBannerProduct(banner.linkTargetId)
          const belongsToBrand = product && (brandId
            ? product.brandId === brandId
            : !product.brandId)
          return { ...banner, linkUrl: belongsToBrand ? `/product/${product.slug}` : undefined }
        } catch (error) {
          console.error(`ব্যানার "${banner.id}"-এর পণ্য লিংক সমাধান করা যায়নি:`, error)
          return { ...banner, linkUrl: undefined }
        }
      }

      if (banner.linkTargetType === 'category') {
        if (!banner.linkTargetId) return { ...banner, linkUrl: undefined }
        try {
          const category = await getCategoryById(banner.linkTargetId)
          return {
            ...banner,
            linkUrl: category?.active ? `/category/${category.slug}` : undefined,
          }
        } catch (error) {
          console.error(`ব্যানার "${banner.id}"-এর ক্যাটাগরি লিংক সমাধান করা যায়নি:`, error)
          return { ...banner, linkUrl: undefined }
        }
      }

      const legacyOrCustomPath = banner.linkUrl?.trim()
      return {
        ...banner,
        linkUrl: legacyOrCustomPath && isInternalBannerPath(legacyOrCustomPath)
          ? legacyOrCustomPath
          : undefined,
      }
    })
  )
}

/**
 * শুধু active banner, `order` অনুযায়ী সাজানো — Home page-এ ব্যবহার হবে।
 */
export async function getActiveBanners(brandId = ''): Promise<HomeBanner[]> {
  const q = query(
    collection(db, BANNERS_COLLECTION),
    where('active', '==', true),
    orderBy('order', 'asc')
  )
  const snapshot = await getDocs(q)
  return snapshot.docs
    .map((d) => ({ id: d.id, ...d.data() }) as HomeBanner)
    .filter((banner) => matchesBrand(banner, brandId))
}

export async function getActiveBannersByPlacement(
  placement: 'hero' | 'middle' | 'triple',
  brandId = ''
): Promise<HomeBanner[]> {
  const q = query(
    collection(db, BANNERS_COLLECTION),
    where('active', '==', true),
    where('placement', '==', placement),
    orderBy('order', 'asc')
  )
  const snapshot = await getDocs(q)
  return snapshot.docs
    .map((d) => ({ id: d.id, ...d.data() }) as HomeBanner)
    .filter((banner) => matchesBrand(banner, brandId))
}

/**
 * অ্যাডমিন প্যানেলের জন্য — active/inactive সবগুলো banner।
 */
export async function getAllBanners(): Promise<HomeBanner[]> {
  const q = query(collection(db, BANNERS_COLLECTION), orderBy('order', 'asc'))
  const snapshot = await getDocs(q)
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as HomeBanner)
}

export async function createBanner(data: Omit<HomeBanner, 'id'>): Promise<string> {
  const ref = await addDoc(collection(db, BANNERS_COLLECTION), {
    ...data,
    brandId: data.brandId ?? '',
  })
  return ref.id
}

export async function updateBanner(
  id: string,
  data: Partial<Omit<HomeBanner, 'id'>>
): Promise<void> {
  const { brandId, ...rest } = data
  await updateDoc(doc(db, BANNERS_COLLECTION, id), {
    ...rest,
    ...(brandId === undefined ? {} : { brandId }),
  })
}

export async function deleteBanner(id: string): Promise<void> {
  await deleteDoc(doc(db, BANNERS_COLLECTION, id))
}