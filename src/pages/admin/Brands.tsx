import { useEffect, useState } from 'react'
import { collection, getCountFromServer, query, where } from 'firebase/firestore'
import { Helmet } from 'react-helmet-async'
import toast from 'react-hot-toast'
import { Plus, Pencil, Trash2, X } from 'lucide-react'
import {
  getAllBrandsAdmin,
  createBrand,
  updateBrand,
  deleteBrand,
} from '../../services/brands/brandService'
import { db } from '../../lib/firebase/config'
import { uploadImageToCloudinary } from '../../lib/cloudinary/upload'
import type { Brand } from '../../types'
import Card from '../../components/common/Card'
import Button from '../../components/common/Button'
import Input from '../../components/common/Input'
import Badge from '../../components/common/Badge'
import { ListSkeleton } from '../../components/common/Skeleton'

function slugify(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  return slug || 'brand'
}

interface BrandFormState {
  name: string
  slug: string
  description: string
  logoUrl: string
  order: number
  active: boolean
}

const emptyForm: BrandFormState = {
  name: '',
  slug: '',
  description: '',
  logoUrl: '',
  order: 0,
  active: true,
}

const Brands = () => {
  const [brands, setBrands] = useState<Brand[]>([])
  const [productCounts, setProductCounts] = useState<Record<string, number>>({})
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<BrandFormState>(emptyForm)
  const [slugError, setSlugError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  async function loadBrands() {
    setIsLoading(true)
    setError(null)
    try {
      const data = await getAllBrandsAdmin()
      const counts = await Promise.all(
        data.map(async (brand) => {
          const result = await getCountFromServer(
            query(collection(db, 'products'), where('brandId', '==', brand.id))
          )
          return [brand.id, result.data().count] as const
        })
      )
      setBrands(data)
      setProductCounts(Object.fromEntries(counts))
    } catch (err) {
      setError('There was a problem loading brands.')
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadBrands()
  }, [])

  function openCreateForm() {
    setEditingId(null)
    setSlugError(null)
    setForm({ ...emptyForm, order: 0, active: true })
    setIsFormOpen(true)
  }

  function openEditForm(brand: Brand) {
    setEditingId(brand.id)
    setSlugError(null)
    setForm({
      name: brand.name ?? '',
      slug: brand.slug ?? '',
      description: brand.description ?? '',
      logoUrl: brand.logoUrl ?? '',
      order: brand.order ?? 0,
      active: brand.active ?? true,
    })
    setIsFormOpen(true)
  }

  function closeForm() {
    setIsFormOpen(false)
    setEditingId(null)
    setSlugError(null)
    setForm(emptyForm)
  }

  function handleNameChange(name: string) {
    setForm((prev) => ({
      ...prev,
      name,
      slug: editingId ? prev.slug : slugify(name),
    }))
    setSlugError(null)
  }

  async function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploading(true)
    try {
      const result = await uploadImageToCloudinary(file)
      setForm((prev) => ({ ...prev, logoUrl: result.secureUrl }))
    } catch (err) {
      toast.error('Image upload failed.')
      console.error(err)
    } finally {
      setIsUploading(false)
      e.target.value = ''
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const name = (form.name ?? '').trim()
    if (!name) {
      toast.error('The name is required.')
      return
    }

    setIsSaving(true)
    try {
      const payload = {
        name,
        slug: (form.slug ?? '').trim(),
        description: (form.description ?? '').trim(),
        logoUrl: (form.logoUrl ?? '').trim(),
        order: form.order ?? 0,
        active: form.active ?? true,
      }

      if (editingId) {
        await updateBrand(editingId, payload)
        toast.success('Brand updated successfully.')
      } else {
        await createBrand(payload)
        toast.success('New brand created successfully.')
      }

      closeForm()
      await loadBrands()
    } catch (err) {
      const message = err instanceof Error ? err.message : ''
      if (message.toLowerCase().includes('slug')) {
        setSlugError(message)
        toast.error(message)
      } else {
        toast.error('There was a problem saving the brand.')
      }
      console.error(err)
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete(brand: Brand) {
    if (!window.confirm(`Are you sure you want to delete the "${brand.name}" brand?`)) return

    setDeletingId(brand.id)
    try {
      const result = await getCountFromServer(
        query(collection(db, 'products'), where('brandId', '==', brand.id))
      )
      const productCount = result.data().count
      if (productCount > 0) {
        setProductCounts((current) => ({ ...current, [brand.id]: productCount }))
        toast.error('This brand still has products. Move or delete them first.')
        return
      }

      await deleteBrand(brand.id)
      toast.success('Brand deleted successfully.')
      await loadBrands()
    } catch (err) {
      toast.error('There was a problem deleting the brand.')
      console.error(err)
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <>
      <Helmet>
        <title>Brand management — Admin — Shoplexᴮᴰ</title>
      </Helmet>

      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-[color:var(--color-deep-green)]">
          Brand management
        </h1>
        <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateForm}>
          New brand
        </Button>
      </div>

      {isFormOpen && (
        <Card className="mb-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-medium">
              {editingId ? 'Edit brand' : 'Add a new brand'}
            </h2>
            <button
              type="button"
              onClick={closeForm}
              className="text-[color:var(--color-text-secondary)] hover:text-black"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Input
              label="Name"
              required
              value={form.name}
              onChange={(e) => handleNameChange(e.target.value)}
              disabled={isSaving}
            />

            <div>
              <Input
                label="Slug"
                value={form.slug}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, slug: e.target.value }))
                  setSlugError(null)
                }}
                hint="Used in the URL, for example: /brand/this-slug"
                disabled={isSaving}
              />
              {slugError && <p className="mt-1 text-xs text-red-600">{slugError}</p>}
              <p className="mt-1 text-xs text-[color:var(--color-text-secondary)]">
                Preview: /brand/{form.slug || '<slug>'}
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[color:var(--color-text-primary)]">
                Description
              </label>
              <textarea
                rows={4}
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                disabled={isSaving}
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-base focus:border-[color:var(--color-emerald)] focus:outline-none focus:ring-2 focus:ring-[color:var(--color-emerald)] disabled:cursor-not-allowed disabled:bg-gray-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[color:var(--color-text-primary)]">
                Logo image
              </label>
              <div className="flex items-center gap-3">
                {form.logoUrl && (
                  <img
                    src={form.logoUrl}
                    alt=""
                    className="h-14 w-14 rounded-lg border border-gray-200 object-cover"
                  />
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  disabled={isSaving || isUploading}
                  className="text-sm"
                />
                {isUploading && <span className="inline-block h-4 w-4 animate-pulse rounded-full bg-[color:var(--color-emerald)]/70" />}
              </div>
            </div>

            <Input
              label="Order (display sequence)"
              type="number"
              value={form.order}
              onChange={(e) => setForm((prev) => ({ ...prev, order: Number(e.target.value) }))}
              disabled={isSaving}
            />

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm((prev) => ({ ...prev, active: e.target.checked }))}
                disabled={isSaving}
                className="h-4 w-4 rounded border-gray-300"
              />
              Active (visible on storefront)
            </label>

            <div className="flex gap-3">
              <Button type="submit" isLoading={isSaving} disabled={isUploading}>
                Save
              </Button>
              <Button type="button" variant="ghost" onClick={closeForm} disabled={isSaving}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {isLoading ? (
        <ListSkeleton rows={4} />
      ) : error ? (
        <p className="py-16 text-center text-red-600">{error}</p>
      ) : brands.length === 0 ? (
        <p className="py-16 text-center text-[color:var(--color-text-secondary)]">
          No brands have been added yet.
        </p>
      ) : (
        <Card padded={false}>
          <div className="flex flex-col divide-y divide-gray-100">
            {brands.map((brand) => (
              <div
                key={brand.id}
                className="flex items-center justify-between gap-4 p-4"
              >
                <div className="flex items-center gap-3">
                  {brand.logoUrl ? (
                    <img
                      src={brand.logoUrl}
                      alt=""
                      loading="lazy"
                      className="h-12 w-12 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="h-12 w-12 rounded-lg bg-gray-100" />
                  )}
                  <div>
                    <p className="font-medium">{brand.name}</p>
                    <p className="text-xs text-[color:var(--color-text-secondary)]">
                      /{brand.slug} · Order: {brand.order} · Products: {productCounts[brand.id] ?? 0}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Badge variant={brand.active ? 'success' : 'neutral'}>
                    {brand.active ? 'Active' : 'Inactive'}
                  </Badge>
                  <button
                    type="button"
                    onClick={() => openEditForm(brand)}
                    className="rounded-lg p-2 text-[color:var(--color-text-secondary)] hover:bg-gray-100"
                    aria-label="Edit"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(brand)}
                    disabled={deletingId === brand.id}
                    className="rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:opacity-50"
                    aria-label="Delete"
                  >
                    {deletingId === brand.id ? (
                      <span className="inline-block h-4 w-4 animate-pulse rounded-full bg-red-500/70" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </>
  )
}

export default Brands
