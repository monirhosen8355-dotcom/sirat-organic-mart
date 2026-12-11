import { useEffect, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import toast from 'react-hot-toast'
import { Trash2 } from 'lucide-react'
import Button from '../../components/common/Button'
import Card from '../../components/common/Card'
import { FormSkeleton } from '../../components/common/Skeleton'
import { applyTheme, cacheRemovedThemes, cancelThemePreview, previewTheme } from '../../lib/theme/themeService'
import {
  getRemovedThemes,
  getSiteTheme,
  saveRemovedThemes,
  saveSiteTheme,
} from '../../services/settings/metaPixelSettingsService'
import { useAuthStore } from '../../store/authStore'
import type { ThemeId } from '../../types'

const WEBSITE_THEMES: Array<{
  id: ThemeId
  number: number
  name: string
  description: string
  colors: [string, string, string]
}> = [
  { id: 'classic', number: 1, name: 'Classic', description: 'চেনা সবুজে আগের পরিচিত ডিজাইন।', colors: ['#F7FAF7', '#10B981', '#14532D'] },
  { id: 'luxe', number: 2, name: 'Luxe', description: 'সোনালি ছোঁয়ায় আভিজাত্যপূর্ণ ডার্ক লুক।', colors: ['#10100F', '#C9A96E', '#F8F4EB'] },
  { id: 'minimal', number: 3, name: 'Minimal', description: 'সাদা ও সরল নকশায় পরিচ্ছন্ন সাজ।', colors: ['#FAFAFA', '#171717', '#E7E5E4'] },
  { id: 'organic', number: 4, name: 'Organic', description: 'ক্রিম ও সবুজে প্রকৃতির স্নিগ্ধ আবহ।', colors: ['#F6F2E9', '#587D54', '#A66F43'] },
  { id: 'bold', number: 5, name: 'Bold', description: 'উজ্জ্বল কমলায় প্রাণবন্ত বাজারের সাজ।', colors: ['#FFFFFF', '#F04A24', '#FFC247'] },
  { id: 'royal', number: 6, name: 'Royal', description: 'নেভি ও টিলে আধুনিক আভিজাত্য।', colors: ['#F1F5FA', '#087E8B', '#10243A'] },
  { id: 'skyline', number: 7, name: 'Skyline', description: 'শান্ত নীল আভায় আধুনিক নকশা।', colors: ['#F7F9FC', '#0A66E8', '#1D1D1F'] },
  { id: 'emerald', number: 8, name: 'Emerald', description: 'সতেজ সবুজে সোনালি প্রাকৃতিক ছোঁয়া।', colors: ['#F4FBF7', '#0E9F6E', '#F5B301'] },
  { id: 'rose', number: 9, name: 'Rose', description: 'গোলাপি ও সোনালিতে কোমল সৌন্দর্য।', colors: ['#FFF7F9', '#D6336C', '#C9A24B'] },
  { id: 'coral', number: 10, name: 'Coral', description: 'উষ্ণ কোরালে প্রাণবন্ত ও বন্ধুত্বপূর্ণ সাজ।', colors: ['#FFF8F5', '#F25C54', '#FFB703'] },
  { id: 'midnight', number: 11, name: 'Midnight', description: 'গভীর ডার্ক লুকে উজ্জ্বল সায়ানের ছোঁয়া।', colors: ['#0B1020', '#22D3EE', '#E8ECF8'] },
  { id: 'lavender', number: 12, name: 'Lavender', description: 'কোমল বেগুনিতে স্নিগ্ধ ও পরিশীলিত নকশা।', colors: ['#F8F6FF', '#6D4AFF', '#A78BFA'] },
  { id: 'mocha', number: 13, name: 'Mocha', description: 'কফির উষ্ণ রঙে আরামদায়ক আবহ।', colors: ['#FAF6F2', '#6F4E37', '#C69C6D'] },
  { id: 'graphite', number: 14, name: 'Graphite', description: 'গাঢ় গ্রাফাইটে উজ্জ্বল লাইমের বৈপরীত্য।', colors: ['#111111', '#A3E635', '#F2F2F2'] },
  { id: 'wine', number: 15, name: 'Wine', description: 'ক্রিম ও মেরুনে সংযত অভিজাত সৌন্দর্য।', colors: ['#FBF5F3', '#7A1F3D', '#B08968'] },
  { id: 'forest', number: 16, name: 'Forest', description: 'বনের সবুজে কোমল মিন্টের উজ্জ্বলতা।', colors: ['#0F1F17', '#5BD18B', '#A7F3D0'] },
  { id: 'slate', number: 17, name: 'Slate', description: 'শীতল ধূসর ও ইন্ডিগোতে পরিপাটি নকশা।', colors: ['#F1F5F9', '#4F46E5', '#14B8A6'] },
  { id: 'sand', number: 18, name: 'Sand', description: 'বালুর উষ্ণ রঙে টেরাকোটার কোমল ছোঁয়া।', colors: ['#F6EFE6', '#B5532F', '#D9A441'] },
  { id: 'petrol', number: 19, name: 'Petrol', description: 'আইভরি ও গভীর টিলে সংযত আভিজাত্য।', colors: ['#FFFDF8', '#0F3D3E', '#C77D4A'] },
  { id: 'olive', number: 20, name: 'Olive', description: 'নরম অলিভ সবুজে শান্ত প্রাকৃতিক আবহ।', colors: ['#F5F8EE', '#5B7F2B', '#C8B560'] },
  { id: 'plum', number: 21, name: 'Plum', description: 'গভীর বেগুনিতে সোনালি আভিজাত্য।', colors: ['#1B1024', '#E5B567', '#C084FC'] },
]

function getPreviewTheme(): ThemeId | null {
  const theme = localStorage.getItem('shoplex-theme-preview')
  return WEBSITE_THEMES.find((item) => item.id === theme)?.id ?? null
}

const Themes = () => {
  const { isAdmin, isLoading } = useAuthStore()
  const [activeTheme, setActiveTheme] = useState<ThemeId>('classic')
  const [selectedTheme, setSelectedTheme] = useState<ThemeId>(() => getPreviewTheme() ?? 'classic')
  const [previewingTheme, setPreviewingTheme] = useState<ThemeId | null>(() => getPreviewTheme())
  const [removedThemes, setRemovedThemes] = useState<ThemeId[]>([])
  const [themeToRemove, setThemeToRemove] = useState<ThemeId | null>(null)
  const [isSavingTheme, setIsSavingTheme] = useState(false)
  const [isSavingRemovedThemes, setIsSavingRemovedThemes] = useState(false)
  const [isLoadingTheme, setIsLoadingTheme] = useState(true)

  useEffect(() => {
    if (isLoading) return

    let isCurrent = true
    Promise.all([getSiteTheme(), getRemovedThemes()])
      .then(([theme, removed]) => {
        if (!isCurrent) return
        setActiveTheme(theme)
        setRemovedThemes(removed)
        cacheRemovedThemes(removed)
        const preview = getPreviewTheme()
        const usablePreview = preview && !removed.includes(preview) ? preview : null
        if (preview && !usablePreview) localStorage.removeItem('shoplex-theme-preview')
        setSelectedTheme(usablePreview ?? theme)
        setPreviewingTheme(usablePreview)
      })
      .catch((error) => {
        console.error(error)
        toast.error('There was a problem loading the website theme.')
      })
      .finally(() => {
        if (isCurrent) setIsLoadingTheme(false)
      })

    return () => {
      isCurrent = false
    }
  }, [isLoading])

  const handleThemeApply = async (theme: ThemeId) => {
    if (removedThemes.includes(theme)) return
    setIsSavingTheme(true)
    try {
      await saveSiteTheme(theme)
      localStorage.removeItem('shoplex-theme-preview')
      applyTheme(theme)
      setActiveTheme(theme)
      setSelectedTheme(theme)
      setPreviewingTheme(null)
      toast.success('Website theme saved successfully.')
    } catch (error) {
      console.error(error)
      toast.error('There was a problem saving the website theme.')
    } finally {
      setIsSavingTheme(false)
    }
  }

  const handleThemePreview = (theme: ThemeId) => {
    if (removedThemes.includes(theme)) return
    previewTheme(theme)
    setSelectedTheme(theme)
    setPreviewingTheme(theme)
  }

  const handleThemePreviewCancel = () => {
    cancelThemePreview(activeTheme)
    setSelectedTheme(activeTheme)
    setPreviewingTheme(null)
  }

  const handleThemeRemove = async () => {
    if (!themeToRemove || themeToRemove === 'classic' || themeToRemove === activeTheme) return
    setIsSavingRemovedThemes(true)
    try {
      const nextRemovedThemes = await saveRemovedThemes([...removedThemes, themeToRemove])
      cacheRemovedThemes(nextRemovedThemes)
      setRemovedThemes(nextRemovedThemes)
      if (previewingTheme === themeToRemove) {
        cancelThemePreview(activeTheme)
        setSelectedTheme(activeTheme)
        setPreviewingTheme(null)
      }
      setThemeToRemove(null)
      toast.success('থিমটি তালিকা থেকে সরানো হয়েছে।')
    } catch (error) {
      console.error(error)
      toast.error('থিমটি সরানো যায়নি। আবার চেষ্টা করুন।')
    } finally {
      setIsSavingRemovedThemes(false)
    }
  }

  const handleThemeRestore = async (theme: ThemeId) => {
    setIsSavingRemovedThemes(true)
    try {
      const nextRemovedThemes = await saveRemovedThemes(removedThemes.filter((removed) => removed !== theme))
      cacheRemovedThemes(nextRemovedThemes)
      setRemovedThemes(nextRemovedThemes)
      toast.success('থিমটি আবার তালিকায় ফিরিয়ে আনা হয়েছে।')
    } catch (error) {
      console.error(error)
      toast.error('থিমটি ফিরিয়ে আনা যায়নি। আবার চেষ্টা করুন।')
    } finally {
      setIsSavingRemovedThemes(false)
    }
  }

  if (isLoading || isLoadingTheme) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <FormSkeleton />
      </div>
    )
  }

  if (!isAdmin) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        Only admin users can change the website theme.
      </div>
    )
  }

  return (
    <>
      <Helmet>
        <title>Website Theme — Admin</title>
      </Helmet>

      <div className="mb-6">
        <h1 className="text-xl font-semibold text-[color:var(--color-deep-green)]">Website Theme</h1>
        <p className="mt-1 text-sm text-[color:var(--color-text-secondary)]">
          Apply চাপলে লাইভ সাইটের ডিজাইন বদলে যাবে।
        </p>
      </div>

      {previewingTheme && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <span className="font-semibold">Preview mode - Save / Cancel</span>
          <div className="flex gap-2">
            <Button type="button" size="sm" isLoading={isSavingTheme} onClick={() => void handleThemeApply(selectedTheme)}>
              Save
            </Button>
            <Button type="button" size="sm" variant="outline" disabled={isSavingTheme} onClick={handleThemePreviewCancel}>
              Cancel
            </Button>
            <a href="/" target="_blank" rel="noreferrer" className="inline-flex h-9 items-center rounded-button px-3 text-sm font-medium text-[color:var(--color-deep-green)] underline-offset-4 hover:underline">
              View storefront
            </a>
          </div>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {WEBSITE_THEMES.filter((theme) => !removedThemes.includes(theme.id)).map((theme) => {
          const isActive = activeTheme === theme.id
          const isPreviewing = previewingTheme === theme.id
          return (
            <Card
              key={theme.id}
              className={`p-5 transition-colors ${
                isActive
                  ? 'border-emerald-500 ring-2 ring-emerald-100'
                  : isPreviewing
                    ? 'border-amber-400 ring-2 ring-amber-100'
                    : ''
              }`}
            >
              <div className="relative mb-5 flex h-28 overflow-hidden rounded-xl border border-gray-200">
                {theme.colors.map((color) => (
                  <span key={color} className="flex-1" style={{ backgroundColor: color }} />
                ))}
                <span className="absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-900 text-xs font-bold text-white shadow-md">
                  {theme.number}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="min-w-0 break-words text-lg font-semibold text-[color:var(--color-text-primary)]">
                  {theme.number} · {theme.name}
                </h2>
                {isActive && (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                    Active
                  </span>
                )}
                {!isActive && isPreviewing && (
                  <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900">
                    Preview
                  </span>
                )}
              </div>
              <p className="mt-1 min-h-10 text-sm leading-5 text-[color:var(--color-text-secondary)]">{theme.description}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button type="button" size="sm" disabled={isSavingTheme || isSavingRemovedThemes} onClick={() => void handleThemeApply(theme.id)}>
                  Apply
                </Button>
                <Button type="button" size="sm" variant="outline" disabled={isSavingTheme || isSavingRemovedThemes} onClick={() => handleThemePreview(theme.id)}>
                  Preview
                </Button>
                {theme.id !== 'classic' && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    leftIcon={<Trash2 className="h-4 w-4" />}
                    disabled={isSavingTheme || isSavingRemovedThemes || isActive}
                    title={isActive ? 'Apply another theme first' : undefined}
                    className="border-red-600 bg-transparent text-red-600 hover:bg-red-50 hover:text-red-700 focus-visible:ring-red-600"
                    onClick={() => setThemeToRemove(theme.id)}
                  >
                    Delete
                  </Button>
                )}
              </div>
            </Card>
          )
        })}
      </div>

      {removedThemes.length > 0 && (
        <details className="mt-8 rounded-xl border border-gray-200 bg-white">
          <summary className="cursor-pointer px-5 py-4 font-semibold text-[color:var(--color-text-primary)]">
            সরানো থিম ({removedThemes.length})
          </summary>
          <div className="grid gap-4 border-t border-gray-200 p-5 sm:grid-cols-2 xl:grid-cols-3">
            {removedThemes.map((id) => {
              const theme = WEBSITE_THEMES.find((item) => item.id === id)
              if (!theme) return null
              return (
                <div key={theme.id} className="rounded-xl border border-gray-200 p-4">
                  <div className="relative mb-3 flex h-14 overflow-hidden rounded-lg border border-gray-200">
                    {theme.colors.map((color) => (
                      <span key={color} className="flex-1" style={{ backgroundColor: color }} />
                    ))}
                    <span className="absolute left-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-900 text-xs font-bold text-white shadow-md">
                      {theme.number}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="min-w-0 break-words font-medium text-[color:var(--color-text-primary)]">
                      {theme.number} · {theme.name}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isSavingRemovedThemes}
                      onClick={() => void handleThemeRestore(theme.id)}
                    >
                      Restore
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </details>
      )}

      {themeToRemove && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="remove-theme-title"
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
          >
            <h2 id="remove-theme-title" className="text-lg font-semibold text-[color:var(--color-text-primary)]">
              এই থিমটি তালিকা থেকে সরাতে চান? পরে ফিরিয়ে আনা যাবে।
            </h2>
            <div className="mt-6 flex justify-end gap-3">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isSavingRemovedThemes}
                onClick={() => setThemeToRemove(null)}
              >
                বাতিল
              </Button>
              <Button
                type="button"
                size="sm"
                variant="danger"
                isLoading={isSavingRemovedThemes}
                onClick={() => void handleThemeRemove()}
              >
                সরান
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default Themes
