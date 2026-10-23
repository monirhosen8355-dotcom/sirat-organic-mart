import { useEffect, useMemo, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import toast from 'react-hot-toast'
import { MessageCircle, Phone, Trash2 } from 'lucide-react'
import Card from '../../components/common/Card'
import Button from '../../components/common/Button'
import { TableSkeleton } from '../../components/common/Skeleton'
import {
  deleteIncompleteOrder,
  deleteOldIncompleteOrders,
  getIncompleteOrders,
  updateIncompleteOrder,
  type IncompleteOrder,
  type IncompleteOrderStatus,
} from '../../services/orders/incompleteOrderService'

const STATUS_LABELS: Record<IncompleteOrderStatus, string> = {
  new: 'নতুন',
  called: 'ফোন করা হয়েছে',
  not_interested: 'আগ্রহী নয়',
  ordered: 'অর্ডার হয়েছে',
}

const STATUS_OPTIONS: (IncompleteOrderStatus | 'all')[] = [
  'all',
  'new',
  'called',
  'not_interested',
  'ordered',
]

function getTimeAgo(timestamp: number): string {
  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000))
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31_536_000],
    ['month', 2_592_000],
    ['week', 604_800],
    ['day', 86_400],
    ['hour', 3_600],
    ['minute', 60],
  ]
  const formatter = new Intl.RelativeTimeFormat('bn', { numeric: 'auto' })
  for (const [unit, seconds] of units) {
    if (elapsedSeconds >= seconds) return formatter.format(-Math.floor(elapsedSeconds / seconds), unit)
  }
  return 'এইমাত্র'
}

const IncompleteOrders = () => {
  const [orders, setOrders] = useState<IncompleteOrder[]>([])
  const [statusFilter, setStatusFilter] = useState<IncompleteOrderStatus | 'all'>('all')
  const [isLoading, setIsLoading] = useState(true)
  const [isPurging, setIsPurging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function loadOrders() {
    setIsLoading(true)
    setError(null)
    try {
      setOrders(await getIncompleteOrders())
    } catch (loadError) {
      setError('অসম্পূর্ণ অর্ডার লোড করতে সমস্যা হয়েছে।')
      const code =
        typeof loadError === 'object' &&
        loadError !== null &&
        'code' in loadError &&
        typeof loadError.code === 'string'
          ? loadError.code
          : 'unknown'
      const message = loadError instanceof Error ? loadError.message : String(loadError)
      console.error('অসম্পূর্ণ অর্ডার Firestore query ব্যর্থ হয়েছে।', {
        code,
        message,
        operation: 'getDocs(incomplete_orders ordered by createdAt desc)',
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadOrders()
  }, [])

  const filteredOrders = useMemo(
    () => statusFilter === 'all'
      ? orders
      : orders.filter((order) => order.status === statusFilter),
    [orders, statusFilter]
  )

  async function handleStatusChange(order: IncompleteOrder, status: IncompleteOrderStatus) {
    const previousStatus = order.status
    setOrders((current) => current.map((item) => item.id === order.id ? { ...item, status } : item))
    try {
      await updateIncompleteOrder(order.id, { status })
      toast.success('স্ট্যাটাস আপডেট হয়েছে')
    } catch (updateError) {
      setOrders((current) => current.map((item) => item.id === order.id
        ? { ...item, status: previousStatus }
        : item))
      toast.error('স্ট্যাটাস আপডেট করা যায়নি')
      console.error(updateError)
    }
  }

  async function handleNoteSave(order: IncompleteOrder, note: string) {
    if (note === order.note) return
    try {
      await updateIncompleteOrder(order.id, { note })
      setOrders((current) => current.map((item) => item.id === order.id ? { ...item, note } : item))
      toast.success('নোট সংরক্ষণ হয়েছে')
    } catch (saveError) {
      toast.error('নোট সংরক্ষণ করা যায়নি')
      console.error(saveError)
    }
  }

  async function handleDelete(order: IncompleteOrder) {
    if (!window.confirm(`"${order.name}"-এর অসম্পূর্ণ অর্ডার মুছে ফেলবেন?`)) return
    try {
      await deleteIncompleteOrder(order.id)
      setOrders((current) => current.filter((item) => item.id !== order.id))
      toast.success('তথ্য মুছে ফেলা হয়েছে')
    } catch (deleteError) {
      toast.error('তথ্য মুছতে সমস্যা হয়েছে')
      console.error(deleteError)
    }
  }

  async function handlePurgeOld() {
    if (!window.confirm('৩০ দিনের বেশি পুরনো অসম্পূর্ণ অর্ডার মুছে ফেলবেন?')) return
    setIsPurging(true)
    try {
      const deletedCount = await deleteOldIncompleteOrders()
      setOrders((current) => current.filter((order) => order.createdAt >= Date.now() - 30 * 24 * 60 * 60 * 1000))
      toast.success(`${deletedCount}টি পুরনো তথ্য মুছে ফেলা হয়েছে`)
    } catch (purgeError) {
      toast.error('পুরনো তথ্য মুছতে সমস্যা হয়েছে')
      console.error(purgeError)
    } finally {
      setIsPurging(false)
    }
  }

  return (
    <>
      <Helmet>
        <title>অসম্পূর্ণ অর্ডার — Admin — Shoplexᴮᴰ</title>
      </Helmet>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[color:var(--color-deep-green)]">অসম্পূর্ণ অর্ডার</h1>
          <p className="mt-1 text-sm text-[color:var(--color-text-secondary)]">
            নতুন: {orders.filter((order) => order.status === 'new').length} · মোট: {orders.length}
          </p>
        </div>
        <Button variant="outline" size="sm" isLoading={isPurging} onClick={handlePurgeOld}>
          পুরনো মুছুন
        </Button>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {STATUS_OPTIONS.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={[
              'rounded-full px-3 py-1.5 text-sm',
              statusFilter === status
                ? 'bg-[color:var(--color-deep-green)] text-white'
                : 'bg-white text-[color:var(--color-text-primary)] ring-1 ring-gray-200',
            ].join(' ')}
          >
            {status === 'all' ? 'সব' : STATUS_LABELS[status]}
          </button>
        ))}
      </div>

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : error ? (
        <p className="py-12 text-center text-red-600">{error}</p>
      ) : filteredOrders.length === 0 ? (
        <p className="py-12 text-center text-[color:var(--color-text-secondary)]">কোনো অসম্পূর্ণ অর্ডার নেই।</p>
      ) : (
        <Card padded={false}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-gray-50 text-xs text-[color:var(--color-text-secondary)]">
                <tr>
                  <th className="px-4 py-3 font-medium">নাম ও ফোন</th>
                  <th className="px-4 py-3 font-medium">পণ্য</th>
                  <th className="px-4 py-3 font-medium">সময়</th>
                  <th className="px-4 py-3 font-medium">স্ট্যাটাস</th>
                  <th className="px-4 py-3 font-medium">নোট</th>
                  <th className="px-4 py-3 font-medium">যোগাযোগ</th>
                  <th className="px-4 py-3 font-medium">মুছুন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredOrders.map((order) => {
                  const whatsappMessage = `আসসালামু আলাইকুম ${order.name}, আপনি ${order.productTitle} পণ্যটি সম্পর্কে জানতে আগ্রহ দেখিয়েছিলেন। কোনো সহায়তা লাগলে জানাবেন।`
                  const whatsappPhone = `88${order.phone.replace(/\D/g, '')}`
                  return (
                    <tr key={order.id} className="align-top">
                      <td className="px-4 py-3">
                        <p className="font-medium">{order.name}</p>
                        <p className="mt-1 text-[color:var(--color-text-secondary)]">{order.phone}</p>
                      </td>
                      <td className="px-4 py-3">{order.productTitle}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-[color:var(--color-text-secondary)]">
                        {getTimeAgo(order.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={order.status}
                          onChange={(event) => handleStatusChange(order, event.target.value as IncompleteOrderStatus)}
                          className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs"
                        >
                          {(Object.entries(STATUS_LABELS) as [IncompleteOrderStatus, string][]).map(([value, label]) => (
                            <option key={value} value={value}>{label}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <input
                          key={`${order.id}-${order.note}`}
                          type="text"
                          defaultValue={order.note}
                          maxLength={300}
                          placeholder="নোট লিখুন"
                          onBlur={(event) => handleNoteSave(order, event.currentTarget.value)}
                          className="w-36 rounded-lg border border-gray-200 px-2 py-1.5 text-xs"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <a
                            href={`tel:${order.phone}`}
                            aria-label={`${order.name}-কে ফোন করুন`}
                            className="rounded-lg bg-emerald-50 p-2 text-emerald-700"
                          >
                            <Phone className="h-4 w-4" />
                          </a>
                          <a
                            href={`https://wa.me/${whatsappPhone}?text=${encodeURIComponent(whatsappMessage)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${order.name}-কে হোয়াটসঅ্যাপ করুন`}
                            className="rounded-lg bg-green-50 p-2 text-green-700"
                          >
                            <MessageCircle className="h-4 w-4" />
                          </a>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleDelete(order)}
                          aria-label={`${order.name}-এর তথ্য মুছুন`}
                          className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  )
}

export default IncompleteOrders
