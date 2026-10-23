import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { deleteField } from 'firebase/firestore'
import toast from 'react-hot-toast'
import {
  createAffiliateProduct,
  getProductById,
  updateProduct,
} from '../../services/products/productService'
import { getAllCategories } from '../../services/categories/categoryService'
import { affiliateProductSchema, type AffiliateProductFormData } from '../../lib/validation/affiliateProductSchema'
import type { Category } from '../../types'
import Card from '../../components/common/Card'
import Button from '../../components/common/Button'
import Input from '../../components/common/Input'
import { FormSkeleton } from '../../components/common/Skeleton'

const emptyForm: AffiliateProductFormData = {
  name: '',
  slug: '',
  sku: '',
  categoryId: '',
  shortDescription: '',
  fullDescription: '',
  images: [],
  price: '',
  originalPrice: '',
  rating: '',
  reviewCount: '',
  priceCurrency: '',
  keywords: '',
  tags: '',
  affiliateUrl: '',
}

function slugify(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
}

function splitValues(value: string): string[] {
  return value.split(',').map((item) => item.trim()).filter(Boolean)
}

function generateAffiliateSku(name: string): string {
  const namePrefix = slugify(name).replace(/-/g, '').slice(0, 8).toUpperCase() || 'PRODUCT'
  const uniqueSuffix = crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase()
  return `AFF-${namePrefix}-${uniqueSuffix}`
}

const AffiliateProductForm = () => {
  const { id } = useParams<{ id: string }>()
  const isEditMode = Boolean(id)
  const navigate = useNavigate()
  const [categories, setCategories] = useState<Category[]>([])
  const [form, setForm] = useState<AffiliateProductFormData>(emptyForm)
  const [createdAt, setCreatedAt] = useState<number | undefined>()
  const [productFlags, setProductFlags] = useState({
    featured: false,
    active: true,
    showOnMahfil: false,
  })
  const [isLoading, setIsLoading] = useState(isEditMode)
  const [isSaving, setIsSaving] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    async function loadInitialData() {
      try {
        const categoryData = await getAllCategories()
        setCategories(categoryData)

        if (id) {
          const product = await getProductById(id)
          if (!product || product.type !== 'affiliate') {
            setLoadError('Affiliate product not found.')
            return
          }
          setCreatedAt(product.createdAt)
          setProductFlags({
            featured: product.featured,
            active: product.active,
            showOnMahfil: product.showOnMahfil ?? false,
          })
          setForm({
            name: product.name,
            slug: product.slug,
            sku: product.sku,
            categoryId: product.categoryId,
            shortDescription: product.shortDescription,
            fullDescription: product.fullDescription,
            images: product.images,
            price: product.price === undefined ? '' : String(product.price),
            originalPrice: product.originalPrice === undefined ? '' : String(product.originalPrice),
            rating: product.rating === undefined ? '' : String(product.rating),
            reviewCount: product.reviewCount === undefined ? '' : String(product.reviewCount),
            priceCurrency: product.priceCurrency ?? '',
            keywords: product.keywords?.join(', ') ?? '',
            tags: product.tags?.join(', ') ?? '',
            affiliateUrl: product.affiliateUrl ?? '',
          })
        } else if (categoryData.length > 0) {
          const defaultCategory = categoryData.find((category) => category.active)
          if (defaultCategory) {
            setForm((current) => ({ ...current, categoryId: defaultCategory.id }))
          }
        }
      } catch (error) {
        setLoadError('There was a problem loading the data.')
        console.error(error)
      } finally {
        setIsLoading(false)
      }
    }

    void loadInitialData()
  }, [id])

  function handleNameChange(name: string) {
    setForm((current) => ({ ...current, name }))
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    const generatedSlug = slugify(form.name) || 'affiliate-product'
    const result = affiliateProductSchema.safeParse({
      ...form,
      slug: generatedSlug,
      sku: generateAffiliateSku(form.name),
      priceCurrency: 'BDT',
    })
    if (!result.success) {
      toast.error(result.error.issues[0]?.message ?? 'Check the product details.')
      return
    }

    setIsSaving(true)
    try {
      const now = Date.now()
      const data = {
        type: 'affiliate' as const,
        name: result.data.name,
        slug: result.data.slug,
        sku: result.data.sku,
        shortDescription: result.data.shortDescription,
        fullDescription: result.data.fullDescription,
        price: Number(result.data.price),
        originalPrice: result.data.originalPrice === '' ? undefined : Number(result.data.originalPrice),
        rating: result.data.rating === '' ? undefined : Number(result.data.rating),
        reviewCount: result.data.reviewCount === '' ? undefined : Number(result.data.reviewCount),
        priceCurrency: 'BDT',
        categoryId: result.data.categoryId || categories.find((category) => category.active)?.id || '',
        images: result.data.images,
        affiliateUrl: result.data.affiliateUrl,
        keywords: splitValues(result.data.keywords),
        tags: splitValues(result.data.tags),
        featured: productFlags.featured,
        active: productFlags.active,
        showOnMahfil: productFlags.showOnMahfil,
        createdAt: createdAt ?? now,
        updatedAt: now,
      }

      if (id) {
        await updateProduct(id, {
          ...data,
          originalPrice: result.data.originalPrice === '' ? deleteField() : Number(result.data.originalPrice),
          rating: result.data.rating === '' ? deleteField() : Number(result.data.rating),
          reviewCount: result.data.reviewCount === '' ? deleteField() : Number(result.data.reviewCount),
        })
        toast.success('Affiliate product updated successfully.')
      } else {
        await createAffiliateProduct(data)
        toast.success('Affiliate product created successfully.')
      }
      navigate('/admin/products')
    } catch (error) {
      toast.error('There was a problem saving the affiliate product.')
      console.error(error)
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl py-6">
        <FormSkeleton />
      </div>
    )
  }

  if (loadError) return <p className="py-16 text-center text-red-600">{loadError}</p>

  return (
    <>
      <Helmet>
        <title>{isEditMode ? 'Edit affiliate product' : 'New affiliate product'} — Admin — Shoplexᴮᴰ</title>
      </Helmet>

      <h1 className="mb-6 text-xl font-semibold text-[color:var(--color-deep-green)]">
        {isEditMode ? 'Edit affiliate product' : 'New affiliate product'}
      </h1>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Card className="flex flex-col gap-4">
          <Input
            label="Product link"
            type="url"
            value={form.affiliateUrl}
            onChange={(event) => setForm((current) => ({ ...current, affiliateUrl: event.target.value }))}
            disabled={isSaving}
          />
          <Input
            label="Name"
            required
            value={form.name}
            onChange={(event) => handleNameChange(event.target.value)}
            disabled={isSaving}
          />
          <label className="block text-sm font-medium text-[color:var(--color-text-primary)]">
            Category
            <select
              value={form.categoryId}
              onChange={(event) => setForm((current) => ({ ...current, categoryId: event.target.value }))}
              disabled={isSaving}
              className="mt-1.5 h-11 w-full rounded-lg border border-gray-300 bg-white px-3.5 text-base focus:border-[color:var(--color-emerald)] focus:outline-none focus:ring-2 focus:ring-[color:var(--color-emerald)]"
            >
              <option value="">Use default category</option>
              {categories.filter((category) => category.active).map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </label>
          <Input
            label="Price"
            required
            type="number"
            min={0}
            step="any"
            value={form.price}
            onChange={(event) => setForm((current) => ({ ...current, price: event.target.value }))}
            disabled={isSaving}
          />
          <Input
            label="Original price"
            type="number"
            min={0}
            step="any"
            value={form.originalPrice}
            onChange={(event) => setForm((current) => ({ ...current, originalPrice: event.target.value }))}
            disabled={isSaving}
          />
          <Input
            label="Rating"
            type="number"
            min={0}
            max={5}
            step={0.1}
            value={form.rating}
            onChange={(event) => setForm((current) => ({ ...current, rating: event.target.value }))}
            disabled={isSaving}
          />
          <Input
            label="Review count"
            type="number"
            min={0}
            step={1}
            value={form.reviewCount}
            onChange={(event) => setForm((current) => ({ ...current, reviewCount: event.target.value }))}
            disabled={isSaving}
          />
          <div>
            <Input
              label="Image URL"
              type="url"
              value={form.images[0] ?? ''}
              onChange={(event) => setForm((current) => ({
                ...current,
                images: event.target.value ? [event.target.value] : [],
              }))}
              disabled={isSaving}
            />
            {form.images[0] && (
              <img
                src={form.images[0]}
                alt="Product image preview"
                className="mt-2 h-16 w-16 rounded-lg border border-gray-200 object-cover"
              />
            )}
          </div>
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={productFlags.active}
                onChange={(event) => setProductFlags((current) => ({ ...current, active: event.target.checked }))}
                disabled={isSaving}
                className="h-4 w-4 rounded border-gray-300"
              />
              Active
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={productFlags.featured}
                onChange={(event) => setProductFlags((current) => ({ ...current, featured: event.target.checked }))}
                disabled={isSaving}
                className="h-4 w-4 rounded border-gray-300"
              />
              Featured
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={productFlags.showOnMahfil}
                onChange={(event) => setProductFlags((current) => ({ ...current, showOnMahfil: event.target.checked }))}
                disabled={isSaving}
                className="h-4 w-4 rounded border-gray-300"
              />
              MahfilMap-এ দেখাও
            </label>
          </div>
          <Button type="submit" isLoading={isSaving}>
            Save
          </Button>
        </Card>
      </form>
    </>
  )
}

export default AffiliateProductForm
