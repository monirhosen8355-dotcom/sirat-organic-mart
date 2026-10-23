import { useEffect, useRef, useState, type FormEvent } from 'react'
import Input from '../common/Input'
import Button from '../common/Button'
import { checkoutSchema, type CheckoutFormData } from '../../lib/validation/checkoutSchema'
import { normalizeBangladeshiPhone } from '../../lib/validation/bangladeshiPhone'
import { DELIVERY_CHARGES, DELIVERY_ZONE_LABELS, type DeliveryZone } from '../../lib/delivery/deliveryZones'
import { captureIncompleteOrderLead } from '../../services/orders/incompleteOrderCaptureService'

interface CheckoutFormProps {
  onSubmit: (data: CheckoutFormData) => void
  isSubmitting: boolean
  deliveryZone: DeliveryZone | null
  onDeliveryZoneChange: (zone: DeliveryZone) => void
  leadProducts: { id: string; title: string }[]
}

type FormErrors = Partial<Record<keyof CheckoutFormData, string>>

const CheckoutForm = ({
  onSubmit,
  isSubmitting,
  deliveryZone,
  onDeliveryZoneChange,
  leadProducts,
}: CheckoutFormProps) => {
  const [values, setValues] = useState({
    customerName: '',
    customerPhone: '',
    deliveryAddress: '',
    deliveryNote: '',
  })
  const [errors, setErrors] = useState<FormErrors>({})
  const [typingRevision, setTypingRevision] = useState(0)
  const honeypotRef = useRef<HTMLInputElement>(null)
  const capturedLeads = useRef(new Map<string, { phone: string; name: string }>())
  const requestQueues = useRef(new Map<string, Promise<void>>())

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem('incomplete-order-leads')
      if (!stored) return
      const parsed: unknown = JSON.parse(stored)
      if (!Array.isArray(parsed)) return
      parsed.forEach((item: unknown) => {
        if (
          item &&
          typeof item === 'object' &&
          'productId' in item &&
          typeof item.productId === 'string' &&
          'phone' in item &&
          typeof item.phone === 'string' &&
          'name' in item &&
          typeof item.name === 'string'
        ) {
          capturedLeads.current.set(item.productId, { phone: item.phone, name: item.name })
        }
      })
    } catch (error) {
      console.error('অসম্পূর্ণ অর্ডার সেশনের তথ্য পড়া যায়নি:', error)
    }
  }, [])

  useEffect(() => {
    const phone = normalizeBangladeshiPhone(values.customerPhone)
    const name = values.customerName.trim()
    if (!phone || name.length < 2 || leadProducts.length === 0) return

    const timer = window.setTimeout(() => {
      leadProducts.forEach((product) => {
        const previous = requestQueues.current.get(product.id) ?? Promise.resolve()
        const next = previous.catch(() => undefined).then(async () => {
          const existing = capturedLeads.current.get(product.id)
          if (existing?.name === name) return

          await captureIncompleteOrderLead(
            {
              name,
              phone: existing?.phone ?? phone,
              product,
            },
            honeypotRef.current?.value ?? ''
          )

          capturedLeads.current.set(product.id, {
            phone: existing?.phone ?? phone,
            name,
          })
          sessionStorage.setItem(
            'incomplete-order-leads',
            JSON.stringify(
              [...capturedLeads.current.entries()].map(([productId, lead]) => ({
                productId,
                ...lead,
              }))
            )
          )
        })
        requestQueues.current.set(product.id, next)
        void next.catch((error: unknown) => {
          console.error('অসম্পূর্ণ অর্ডারের তথ্য পাঠানো যায়নি:', error)
        })
      })
    }, 1500)

    return () => window.clearTimeout(timer)
  }, [values.customerName, values.customerPhone, values.deliveryAddress, values.deliveryNote, typingRevision, leadProducts])

  const handleChange = (field: keyof typeof values) => (e: FormEvent<HTMLInputElement>) => {
    // e.currentTarget শুধু event dispatch-এর সময় synchronously valid থাকে।
    // setValues-এর functional updater-এর ভেতরে e.currentTarget অ্যাক্সেস করলে
    // React batching-এর কারণে মাঝে মাঝে সেটা null হয়ে যায় (event ততক্ষণে
    // dispatch শেষ করে ফেলেছে) — তাই আগেই value বের করে নেওয়া হলো।
    const value = e.currentTarget.value
    setTypingRevision((revision) => revision + 1)
    setValues((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()

    const result = checkoutSchema.safeParse({ ...values, deliveryZone })

    if (!result.success) {
      const fieldErrors: FormErrors = {}
      for (const issue of result.error.issues) {
        const field = issue.path[0] as keyof CheckoutFormData
        if (!fieldErrors[field]) fieldErrors[field] = issue.message
      }
      setErrors(fieldErrors)
      return
    }

    setErrors({})
    onSubmit(result.data)
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <Input
        label="আপনার নাম"
        placeholder="যেমন: রহিম উদ্দিন"
        required
        value={values.customerName}
        onChange={handleChange('customerName')}
        error={errors.customerName}
        disabled={isSubmitting}
      />
      <label
        aria-hidden="true"
        className="absolute -left-[10000px] h-px w-px overflow-hidden"
      >
        কোম্পানির ওয়েবসাইট
        <input
          ref={honeypotRef}
          type="text"
          name="companyWebsite"
          tabIndex={-1}
          autoComplete="off"
        />
      </label>

      <Input
        label="মোবাইল নম্বর"
        type="tel"
        inputMode="numeric"
        placeholder="017XXXXXXXX"
        required
        value={values.customerPhone}
        onChange={handleChange('customerPhone')}
        error={errors.customerPhone}
        disabled={isSubmitting}
      />
      <p className="-mt-3 text-xs text-[color:var(--color-text-secondary)]">
        অর্ডার সম্পূর্ণ না হলে সহায়তার জন্য আমরা আপনাকে ফোন করতে পারি।
      </p>

      <div className="w-full">
        <label className="mb-1.5 block text-sm font-medium text-[color:var(--color-text-primary)]">
          ডেলিভারি এলাকা
          <span className="ml-0.5 text-red-600">*</span>
        </label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {(Object.keys(DELIVERY_ZONE_LABELS) as DeliveryZone[]).map((zone) => (
            <label
              key={zone}
              className={[
                'flex cursor-pointer items-center justify-between rounded-lg border px-3.5 py-2.5 text-sm transition-colors',
                deliveryZone === zone
                  ? 'border-[color:var(--color-emerald)] bg-[color:var(--color-emerald)]/5'
                  : 'border-gray-300 hover:border-gray-400',
                isSubmitting ? 'cursor-not-allowed opacity-70' : '',
              ].join(' ')}
            >
              <span className="flex items-center gap-2">
                <input
                  type="radio"
                  name="deliveryZone"
                  value={zone}
                  checked={deliveryZone === zone}
                  onChange={() => onDeliveryZoneChange(zone)}
                  disabled={isSubmitting}
                  className="h-4 w-4 accent-[color:var(--color-emerald)]"
                />
                {DELIVERY_ZONE_LABELS[zone]}
              </span>
              <span className="font-medium text-[color:var(--color-text-secondary)]">
                ৳{DELIVERY_CHARGES[zone]}
              </span>
            </label>
          ))}
        </div>
        {errors.deliveryZone && (
          <p role="alert" className="mt-1 text-xs text-red-600">
            {errors.deliveryZone}
          </p>
        )}
      </div>

      <div className="w-full">
        <label
          htmlFor="deliveryAddress"
          className="mb-1.5 block text-sm font-medium text-[color:var(--color-text-primary)]"
        >
          সম্পূর্ণ ঠিকানা
          <span className="ml-0.5 text-red-600">*</span>
        </label>
        <textarea
          id="deliveryAddress"
          required
          rows={3}
          placeholder="বাসা/ফ্ল্যাট নং, রোড, এলাকা, থানা, জেলা"
          value={values.deliveryAddress}
          onChange={(e) => {
            setTypingRevision((revision) => revision + 1)
            setValues((prev) => ({ ...prev, deliveryAddress: e.target.value }))
          }}
          disabled={isSubmitting}
          aria-invalid={!!errors.deliveryAddress}
          className={[
            'w-full rounded-lg border bg-white px-3.5 py-2.5 text-base text-[color:var(--color-text-primary)] placeholder:text-[color:var(--color-text-secondary)] transition-colors duration-150',
            'focus:outline-none focus:ring-2 focus:ring-offset-1',
            errors.deliveryAddress
              ? 'border-red-500 focus:ring-red-500'
              : 'border-gray-300 focus:border-[color:var(--color-emerald)] focus:ring-[color:var(--color-emerald)]',
            'disabled:cursor-not-allowed disabled:bg-gray-100 disabled:opacity-70',
          ].join(' ')}
        />
        {errors.deliveryAddress && (
          <p role="alert" className="mt-1 text-xs text-red-600">
            {errors.deliveryAddress}
          </p>
        )}
      </div>

      <Input
        label="অর্ডার নোট (ঐচ্ছিক)"
        placeholder="বিশেষ কোনো নির্দেশনা থাকলে লিখুন"
        value={values.deliveryNote}
        onChange={handleChange('deliveryNote')}
        error={errors.deliveryNote}
        disabled={isSubmitting}
      />

      <Button type="submit" size="lg" fullWidth isLoading={isSubmitting}>
        অর্ডার কনফার্ম করুন (ক্যাশ অন ডেলিভারি)
      </Button>
    </form>
  )
}

export default CheckoutForm