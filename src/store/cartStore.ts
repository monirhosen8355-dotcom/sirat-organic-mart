import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CartItem } from '../types'
import { getActiveBrands } from '../services/brands/brandService'

interface CartState {
  items: CartItem[]
  addItem: (item: CartItem) => void
  removeItem: (productId: string, variantId?: string) => void
  updateQuantity: (productId: string, quantity: number, variantId?: string) => void
  clearCart: () => void
  itemCount: () => number
  subtotal: () => number
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (item) => {
        if (item.productType === 'affiliate') return

        const cartItem: CartItem = {
          ...item,
          brandId: item.brandId ?? '',
          brandName: item.brandName ?? '',
        }
        const existing = get().items.find(
          (i) => i.productId === cartItem.productId && i.variantId === cartItem.variantId
        )
        if (existing) {
          set({
            items: get().items.map((i) =>
              i === existing ? { ...i, quantity: i.quantity + cartItem.quantity } : i
            ),
          })
        } else {
          set({ items: [...get().items, cartItem] })
        }

        if (cartItem.brandId && !cartItem.brandName) {
          getActiveBrands()
            .then((brands) => {
              const brandName = brands.find((brand) => brand.id === cartItem.brandId)?.name
              if (!brandName) return

              set({
                items: get().items.map((storedItem) =>
                  storedItem.productId === cartItem.productId &&
                  storedItem.variantId === cartItem.variantId &&
                  storedItem.brandId === cartItem.brandId &&
                  !storedItem.brandName
                    ? { ...storedItem, brandName }
                    : storedItem
                ),
              })
            })
            .catch((error) => {
              console.error('Failed to resolve cart item brand name:', error)
            })
        }
      },

      removeItem: (productId, variantId) => {
        set({
          items: get().items.filter(
            (i) => !(i.productId === productId && i.variantId === variantId)
          ),
        })
      },

      updateQuantity: (productId, quantity, variantId) => {
        set({
          items: get().items.map((i) =>
            i.productId === productId && i.variantId === variantId
              ? { ...i, quantity }
              : i
          ),
        })
      },

      clearCart: () => set({ items: [] }),

      itemCount: () => get().items.reduce((sum, i) => sum + i.quantity, 0),

      subtotal: () => get().items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    }),
    { name: 'sirat-cart-storage' }
  )
)