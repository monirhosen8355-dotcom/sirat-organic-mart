import { getRemovedThemes, getSiteTheme } from '../../services/settings/metaPixelSettingsService'
import type { ThemeId } from '../../types'

const THEME_CACHE_KEY = 'shoplex-theme'
const THEME_PREVIEW_KEY = 'shoplex-theme-preview'
const REMOVED_THEME_CACHE_KEY = 'shoplex-removed-themes'

const FONT_STYLESHEETS: Partial<Record<ThemeId, string>> = {
  luxe: 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&display=swap',
  minimal: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
  organic: 'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap',
  bold: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
  royal: 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap',
  skyline: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
  emerald: 'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap',
  rose: 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&display=swap',
  coral: 'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap',
  midnight: 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap',
}

const isThemeId = (theme: string | null): theme is ThemeId =>
  theme === 'classic' || theme === 'luxe' || theme === 'minimal' ||
  theme === 'organic' || theme === 'bold' || theme === 'royal' ||
  theme === 'skyline' || theme === 'emerald' || theme === 'rose' ||
  theme === 'coral' || theme === 'midnight' || theme === 'lavender' ||
  theme === 'mocha' || theme === 'graphite' || theme === 'wine' ||
  theme === 'forest' || theme === 'slate' || theme === 'sand' ||
  theme === 'petrol' || theme === 'olive' || theme === 'plum'

const isRemovedThemeId = (theme: string): theme is ThemeId =>
  theme !== 'classic' && isThemeId(theme)

function getCachedRemovedThemes(): ThemeId[] {
  try {
    const cached = localStorage.getItem(REMOVED_THEME_CACHE_KEY)
    const parsed: unknown = cached ? JSON.parse(cached) : []
    return Array.isArray(parsed)
      ? [...new Set(parsed.filter((theme): theme is ThemeId => typeof theme === 'string' && isRemovedThemeId(theme)))]
      : []
  } catch (error) {
    console.error('Failed to read removed themes from the local cache.', error)
    return []
  }
}

export function cacheRemovedThemes(themes: readonly ThemeId[]) {
  try {
    const removedThemes = themes.filter((theme): theme is ThemeId => isThemeId(theme) && theme !== 'classic')
    localStorage.setItem(REMOVED_THEME_CACHE_KEY, JSON.stringify([...new Set(removedThemes)]))
  } catch (error) {
    console.error('Failed to cache removed themes locally.', error)
  }
}

function loadThemeFont(theme: ThemeId) {
  const href = FONT_STYLESHEETS[theme]
  if (!href || document.querySelector(`link[data-theme-font="${theme}"]`)) return

  const stylesheet = document.createElement('link')
  stylesheet.rel = 'stylesheet'
  stylesheet.href = href
  stylesheet.dataset.themeFont = theme
  document.head.appendChild(stylesheet)
}

export function applyTheme(theme: ThemeId) {
  const activeTheme = getCachedRemovedThemes().includes(theme) ? 'classic' : theme
  document.documentElement.dataset.theme = activeTheme
  loadThemeFont(activeTheme)
  localStorage.setItem(THEME_CACHE_KEY, activeTheme)
}

export function previewTheme(theme: ThemeId) {
  const preview = getCachedRemovedThemes().includes(theme) ? 'classic' : theme
  document.documentElement.dataset.theme = preview
  loadThemeFont(preview)
  localStorage.setItem(THEME_PREVIEW_KEY, preview)
}

export function cancelThemePreview(savedTheme: ThemeId) {
  localStorage.removeItem(THEME_PREVIEW_KEY)
  applyTheme(savedTheme)
}

export async function initializeSiteTheme() {
  const previewThemeId = localStorage.getItem(THEME_PREVIEW_KEY)
  try {
    const [savedTheme, removedThemes] = await Promise.all([getSiteTheme(), getRemovedThemes()])
    cacheRemovedThemes(removedThemes)

    if (isThemeId(previewThemeId) && !removedThemes.includes(previewThemeId)) {
      document.documentElement.dataset.theme = previewThemeId
      loadThemeFont(previewThemeId)
      return
    }

    if (previewThemeId) localStorage.removeItem(THEME_PREVIEW_KEY)
    applyTheme(removedThemes.includes(savedTheme) ? 'classic' : savedTheme)
  } catch (error) {
    console.error('Failed to load the storefront theme; using the cached theme.', error)
    const cachedTheme = localStorage.getItem(THEME_CACHE_KEY)
    const removedThemes = getCachedRemovedThemes()
    const fallbackTheme = isThemeId(cachedTheme) && !removedThemes.includes(cachedTheme)
      ? cachedTheme
      : 'classic'
    if (isThemeId(previewThemeId) && !removedThemes.includes(previewThemeId)) {
      document.documentElement.dataset.theme = previewThemeId
      loadThemeFont(previewThemeId)
      return
    }
    if (previewThemeId) localStorage.removeItem(THEME_PREVIEW_KEY)
    applyTheme(fallbackTheme)
  }
}
