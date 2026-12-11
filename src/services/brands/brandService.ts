import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
} from 'firebase/firestore'
import { db } from '../../lib/firebase/config'
import type { Brand } from '../../types'

const BRANDS_COLLECTION = 'brands'
const ACTIVE_BRANDS_CACHE_DURATION_MS = 5 * 60 * 1000
let activeBrandsCache: Brand[] | null = null
let activeBrandsCachedAt = 0
let activeBrandsRequest: Promise<Brand[]> | null = null
const RESERVED_SLUGS = new Set([
  'admin',
  'shop',
  'cart',
  'checkout',
  'search',
  'category',
  'product',
  'brand',
  'brands',
  'order-tracking',
])
const URL_SAFE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function assertValidBrandSlug(slug: string): void {
  if (!URL_SAFE_SLUG.test(slug)) {
    throw new Error('Brand slug must contain only lowercase letters, numbers, and single hyphens.')
  }
  if (RESERVED_SLUGS.has(slug)) {
    throw new Error(`The brand slug "${slug}" is reserved.`)
  }
}

async function assertUniqueBrandSlug(slug: string, currentBrandId?: string): Promise<void> {
  const q = query(collection(db, BRANDS_COLLECTION), where('slug', '==', slug))
  const snapshot = await getDocs(q)
  if (snapshot.docs.some((brand) => brand.id !== currentBrandId)) {
    throw new Error(`The brand slug "${slug}" is already in use.`)
  }
}

/**
 * Active brands ordered for storefront use.
 */
export async function getActiveBrands(): Promise<Brand[]> {
  if (
    activeBrandsCache &&
    Date.now() - activeBrandsCachedAt < ACTIVE_BRANDS_CACHE_DURATION_MS
  ) {
    return activeBrandsCache
  }
  if (activeBrandsRequest) return activeBrandsRequest

  const request = (async () => {
    const q = query(
      collection(db, BRANDS_COLLECTION),
      where('active', '==', true),
      orderBy('order', 'asc')
    )
    const snapshot = await getDocs(q)
    const brands = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Brand)
    activeBrandsCache = brands
    activeBrandsCachedAt = Date.now()
    return brands
  })()

  activeBrandsRequest = request
  try {
    return await request
  } finally {
    if (activeBrandsRequest === request) activeBrandsRequest = null
  }
}

/**
 * All brands ordered for admin use.
 */
export async function getAllBrandsAdmin(): Promise<Brand[]> {
  const q = query(collection(db, BRANDS_COLLECTION), orderBy('order', 'asc'))
  const snapshot = await getDocs(q)
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Brand)
}

export async function getBrandBySlug(slug: string): Promise<Brand | null> {
  const q = query(
    collection(db, BRANDS_COLLECTION),
    where('slug', '==', slug),
    where('active', '==', true)
  )
  const snapshot = await getDocs(q)
  if (snapshot.empty) return null
  const d = snapshot.docs[0]
  return { id: d.id, ...d.data() } as Brand
}

export async function getBrandById(id: string): Promise<Brand | null> {
  const ref = doc(db, BRANDS_COLLECTION, id)
  const snapshot = await getDoc(ref)
  return snapshot.exists() ? ({ id: snapshot.id, ...snapshot.data() } as Brand) : null
}

export async function createBrand(
  data: Omit<Brand, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  assertValidBrandSlug(data.slug)
  await assertUniqueBrandSlug(data.slug)
  const now = Date.now()
  const ref = await addDoc(collection(db, BRANDS_COLLECTION), {
    ...data,
    createdAt: now,
    updatedAt: now,
  })
  return ref.id
}

export async function updateBrand(
  id: string,
  data: Partial<Omit<Brand, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  if (data.slug !== undefined) {
    assertValidBrandSlug(data.slug)
    await assertUniqueBrandSlug(data.slug, id)
  }
  await updateDoc(doc(db, BRANDS_COLLECTION, id), {
    ...data,
    updatedAt: Date.now(),
  })
}

export async function deleteBrand(id: string): Promise<void> {
  await deleteDoc(doc(db, BRANDS_COLLECTION, id))
}
