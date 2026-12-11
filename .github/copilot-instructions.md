# Shoplex Project Guide

## Project
- Shoplex is a Bangla-first online storefront for natural and organic products.
- Stack: React 19, TypeScript, Vite, Tailwind CSS 4, React Router, Zustand, Firebase, and lucide-react.
- Firebase Hosting serves `dist` and rewrites routes to `index.html`; Firestore rules and indexes are at the repository root.
- Firebase Cloud Functions live in `functions/`.

## Architecture
- `src/pages/public/`, `src/pages/account/`, and `src/pages/admin/` contain route pages.
- `src/routes/AppRoutes.tsx` defines routes. Admin pages are nested under `AdminRoute` and `AdminLayout`; the sidebar is in `src/layouts/AdminLayout.tsx`.
- Firestore access is grouped in `src/services/` by feature; Firebase clients are initialized in `src/lib/firebase/config.ts`.
- Main collections include `products`, `categories`, `orders`, `incomplete_orders`, `coupons`, `users` (`addresses` subcollection), `siteSettings`, `homeBanners`, `legalPages`, `supportFAQs`, and `supportConversations` (`messages` subcollection). Product reviews are in `products/{id}/reviews`.
- Theme tokens and storefront overrides are in `src/styles/themes.css`; Tailwind maps theme tokens in `src/index.css`.
- `src/lib/theme/themeService.ts` applies themes; `src/main.tsx` initializes them. IDs are `classic`, `luxe`, `minimal`, `organic`, `bold`, and `royal`.
- The saved theme is the `theme` field on `siteSettings/footer`. Startup applies the cached/preview theme from localStorage before React renders; admin theme controls are at `/admin/themes`.

## Rules for Every Chat
- Do not run builds or tests unless I explicitly ask.
- Never print secrets, keys, or `.env` values.
- Do not change orders, cart, checkout, auth, Cloud Functions, or Firestore rules unless I ask.
- Keep the `classic` theme exactly as it is; it is the default.
- Keep Bangla text in Hind Siliguri.
- Use theme variables instead of hard-coded colors in storefront UI.
- Keep changes small and focused, and report results in short points.

## Brands system rules
- Never change theme files (`src/styles`, `src/lib/theme`), orders/cart/checkout logic, or auth unless the task explicitly asks.
- Do not change existing UI unless the task explicitly asks.
- The main shop uses `brandId === ''`.
- Brand products must never appear in the main shop, search, related products, or another brand's slug lookup.
- Keep changes small and focused.
- Always list every file changed or created.
