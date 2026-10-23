import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { db } from '../../lib/firebase/config'

const INCOMPLETE_ORDERS_COLLECTION = 'incomplete_orders'

export type IncompleteOrderStatus = 'new' | 'called' | 'not_interested' | 'ordered'

export interface IncompleteOrder {
  id: string
  name: string
  phone: string
  productId: string
  productTitle: string
  status: IncompleteOrderStatus
  createdAt: number
  updatedAt: number
  note: string
}

export async function getIncompleteOrders(): Promise<IncompleteOrder[]> {
  const snapshot = await getDocs(query(
    collection(db, INCOMPLETE_ORDERS_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(500)
  ))
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as IncompleteOrder)
}

export async function getNewIncompleteOrderCount(): Promise<number> {
  const result = await getCountFromServer(query(
    collection(db, INCOMPLETE_ORDERS_COLLECTION),
    where('status', '==', 'new')
  ))
  return result.data().count
}

export async function updateIncompleteOrder(
  id: string,
  changes: Partial<Pick<IncompleteOrder, 'status' | 'note'>>
): Promise<void> {
  await updateDoc(doc(db, INCOMPLETE_ORDERS_COLLECTION, id), {
    ...changes,
    updatedAt: Date.now(),
  })
  window.dispatchEvent(new Event('incomplete-orders-updated'))
}

export async function deleteIncompleteOrder(id: string): Promise<void> {
  await deleteDoc(doc(db, INCOMPLETE_ORDERS_COLLECTION, id))
  window.dispatchEvent(new Event('incomplete-orders-updated'))
}

export async function deleteOldIncompleteOrders(): Promise<number> {
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000
  const snapshot = await getDocs(query(
    collection(db, INCOMPLETE_ORDERS_COLLECTION),
    where('createdAt', '<', cutoff)
  ))

  for (let start = 0; start < snapshot.docs.length; start += 500) {
    const batch = writeBatch(db)
    snapshot.docs.slice(start, start + 500).forEach((item) => batch.delete(item.ref))
    await batch.commit()
  }
  window.dispatchEvent(new Event('incomplete-orders-updated'))
  return snapshot.size
}
