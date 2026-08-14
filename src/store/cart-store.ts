import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface GuestCartItem {
  productId: number;
  name: string;
  price: number;
  image: string;
  quantity: number;
}

interface CartState {
  items: GuestCartItem[];
  addItem: (item: Omit<GuestCartItem, "quantity"> & { quantity: number; stock: number }) => void;
  removeItem: (productId: number) => void;
  updateQuantity: (productId: number, quantity: number, stock: number) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],

      addItem: ({ productId, name, price, image, quantity, stock }) =>
        set((state) => {
          const existing = state.items.find((i) => i.productId === productId);
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.productId === productId
                  ? { ...i, quantity: Math.min(i.quantity + quantity, stock) }
                  : i
              ),
            };
          }
          return {
            items: [
              ...state.items,
              { productId, name, price, image, quantity: Math.min(quantity, stock) },
            ],
          };
        }),

      removeItem: (productId) =>
        set((state) => ({
          items: state.items.filter((i) => i.productId !== productId),
        })),

      updateQuantity: (productId, quantity, stock) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.productId === productId
              ? { ...i, quantity: Math.min(Math.max(1, quantity), stock) }
              : i
          ),
        })),

      clearCart: () => set({ items: [] }),
    }),
    {
      name: "guest_cart",
      // Zustand persist 自动用 try-catch 处理 localStorage 异常
    }
  )
);
