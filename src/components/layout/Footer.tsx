import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageCircle, Phone, ShieldCheck, CirclePlay, Camera, BadgeCheck } from 'lucide-react'
import { DEFAULT_FOOTER_SETTINGS, getFooterSettings } from '../../services/settings/metaPixelSettingsService'
import type { SiteFooterSettings } from '../../types'
import BrandName from '../common/BrandName'
import { useBrandPath } from '../../lib/brand/BrandContext'

const GLOBAL_FOOTER_PATHS = [
  '/cart',
  '/checkout',
  '/login',
  '/register',
  '/forgot-password',
  '/account',
  '/order-tracking',
  '/order-confirmation',
]

function FooterQuickLink({ link }: { link: { label: string; href: string } }) {
  const brandHref = useBrandPath(link.href)
  const isGlobalPath = GLOBAL_FOOTER_PATHS.some(
    (path) => link.href === path || link.href.startsWith(`${path}/`)
  )
  const isExternal = /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(link.href)
  const href = isGlobalPath || isExternal ? link.href : brandHref

  return (
    <Link
      to={href}
      className="text-[color:var(--theme-footer-muted)] transition-colors hover:text-[color:var(--theme-footer-accent)]"
    >
      {link.label}
    </Link>
  )
}

function PaymentBadge({ method }: { method: string }) {
  return (
    <div
      className="payment-method-badge inline-flex min-w-36 items-center justify-center rounded-full border border-[color:var(--theme-border)] bg-[color:var(--theme-surface)] px-3 py-1.5 text-xs font-semibold text-[color:var(--theme-footer-text)]"
      aria-label={method}
      title={method}
    >
      {method}
    </div>
  )
}

const Footer = () => {
  const privacyPath = useBrandPath('/privacy-policy')
  const termsPath = useBrandPath('/terms')
  const returnsPath = useBrandPath('/returns-refunds')
  const [settings, setSettings] = useState<SiteFooterSettings>(DEFAULT_FOOTER_SETTINGS)

  useEffect(() => {
    let isMounted = true

    async function loadFooterSettings() {
      try {
        const data = await getFooterSettings()
        if (isMounted) setSettings(data)
      } catch (error) {
        console.error('Failed to load footer settings.', error)
      }
    }

    loadFooterSettings()
    return () => {
      isMounted = false
    }
  }, [])

  const quickLinks = settings.sections.flatMap((section) => section.links).slice(0, 5)
  const configuredPaymentMethods = settings.paymentMethods.filter((method) =>
    ['cod', 'cashondelivery'].includes(method.toLowerCase().replace(/[^a-z]/g, ''))
  )
  const paymentMethods = configuredPaymentMethods.length > 0 ? configuredPaymentMethods : ['Cash on Delivery']

  return (
    <footer className="store-footer bg-[color:var(--theme-footer-background)] text-[color:var(--theme-footer-text)]">
      <div className="store-footer-content mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <div className="store-footer-row flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="store-footer-brand flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[color:var(--theme-footer-accent)] text-sm font-black text-[color:var(--theme-footer-social-hover-text)]">
              S
            </div>
            <div className="min-w-0">
              <div className="text-base font-semibold text-[color:var(--theme-footer-text)]">
                <BrandName />
              </div>
              <div className="mt-1 text-sm leading-relaxed text-[color:var(--theme-footer-muted)]">
                {settings.description}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-sm">
            <a href={`tel:${settings.phone.replace(/\s+/g, '')}`} className="inline-flex items-center gap-1.5 text-[color:var(--theme-footer-muted)] transition-colors hover:text-[color:var(--theme-footer-accent)]">
              <Phone className="h-3.5 w-3.5" />
              {settings.phone}
            </a>
            {settings.whatsapp && (
              <a
                href={settings.whatsapp}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-[color:var(--theme-footer-muted)] transition-colors hover:text-[color:var(--theme-footer-accent)]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
            )}
          </div>
        </div>

        <div className="store-footer-row mt-4 flex flex-col gap-3 border-t border-[color:var(--theme-border)] pt-3 md:flex-row md:items-center md:justify-between">
          <nav className="store-footer-links flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            {quickLinks.map((link) => (
              <FooterQuickLink key={`${link.label}-${link.href}`} link={link} />
            ))}
          </nav>

          <div className="store-footer-socials flex items-center gap-2">
            {settings.facebook && (
              <a href={settings.facebook} target="_blank" rel="noreferrer" aria-label="Facebook" className="footer-social-link inline-flex h-9 w-9 items-center justify-center rounded-full border border-[color:var(--theme-border)] bg-[color:var(--theme-surface)] text-[color:var(--theme-footer-text)] transition hover:bg-[color:var(--theme-footer-accent)] hover:text-[color:var(--theme-footer-social-hover-text)]">
                <BadgeCheck className="h-4 w-4" />
              </a>
            )}
            {settings.instagram && (
              <a href={settings.instagram} target="_blank" rel="noreferrer" aria-label="Instagram" className="footer-social-link inline-flex h-9 w-9 items-center justify-center rounded-full border border-[color:var(--theme-border)] bg-[color:var(--theme-surface)] text-[color:var(--theme-footer-text)] transition hover:bg-[color:var(--theme-footer-accent)] hover:text-[color:var(--theme-footer-social-hover-text)]">
                <Camera className="h-4 w-4" />
              </a>
            )}
            {settings.youtube && (
              <a href={settings.youtube} target="_blank" rel="noreferrer" aria-label="YouTube" className="footer-social-link inline-flex h-9 w-9 items-center justify-center rounded-full border border-[color:var(--theme-border)] bg-[color:var(--theme-surface)] text-[color:var(--theme-footer-text)] transition hover:bg-[color:var(--theme-footer-accent)] hover:text-[color:var(--theme-footer-social-hover-text)]">
                <CirclePlay className="h-4 w-4" />
              </a>
            )}
            {settings.whatsapp && (
              <a href={settings.whatsapp} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="footer-social-link inline-flex h-9 w-9 items-center justify-center rounded-full border border-[color:var(--theme-border)] bg-[color:var(--theme-surface)] text-[color:var(--theme-footer-text)] transition hover:bg-[color:var(--theme-footer-accent)] hover:text-[color:var(--theme-footer-social-hover-text)]">
                <MessageCircle className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>

        <div className="store-footer-row mt-3 flex flex-col gap-3 border-t border-[color:var(--theme-border)] pt-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-[color:var(--theme-footer-text)]">
            <ShieldCheck className="h-4 w-4 text-[color:var(--theme-footer-accent)]" />
            SECURE PAYMENTS
          </div>
          <div className="flex max-w-[24rem] flex-wrap justify-end gap-2">
            {paymentMethods.map((method) => (
              <PaymentBadge key={method} method={method} />
            ))}
          </div>
        </div>

        <div className="store-footer-row store-footer-bottom-row mt-3 flex flex-col gap-1 border-t border-[color:var(--theme-border)] pt-3 text-xs text-[color:var(--theme-footer-muted)] md:flex-row md:items-center md:justify-between">
          <span>{settings.copyrightText}</span>
          <div className="flex flex-wrap items-center gap-3">
            <Link to={privacyPath} className="transition-colors hover:text-[color:var(--theme-footer-accent)]">
              Privacy
            </Link>
            <Link to={termsPath} className="transition-colors hover:text-[color:var(--theme-footer-accent)]">
              Terms
            </Link>
            <Link to={returnsPath} className="transition-colors hover:text-[color:var(--theme-footer-accent)]">
              Refunds
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer