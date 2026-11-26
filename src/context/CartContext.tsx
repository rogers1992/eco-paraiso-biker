"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { Product } from "@/lib/api";
import { getStockInfo } from "@/lib/api";
import {
  addToCart as addToCartItem,
  cartItemCount,
  cartSubtotal,
  commitCart,
  getCartSnapshot,
  getServerCartSnapshot,
  removeFromCart as removeCartItem,
  resolveQuantityLimit,
  subscribeToCart,
  updateQuantity as updateCartQuantity,
  type CartItem,
} from "@/lib/cart";

export type AddItemOutcome =
  | { added: true; quantity: number }
  | { added: false; reason: "max_stock" | "max_quantity" };

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: Product, quantity?: number) => AddItemOutcome;
  removeItem: (productId: number) => CartItem | undefined;
  restoreItems: (items: CartItem[]) => void;
  updateItemQuantity: (productId: number, quantity: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const items = useSyncExternalStore(
    subscribeToCart,
    getCartSnapshot,
    getServerCartSnapshot
  );
  const [isOpen, setIsOpen] = useState(false);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback((product: Product, quantity = 1): AddItemOutcome => {
    const stock = getStockInfo(product);

    const { items: nextItems, result } = addToCartItem(
      getCartSnapshot(),
      {
        productId: product.id,
        name: product.name,
        unitPrice: product.unit_price,
        quantity: 1,
        imageUrl: product.image_url,
        categoryName: product.category_name,
        maxStock: stock.known ? stock.maxStock : undefined,
      },
      quantity
    );

    if (result.added) {
      commitCart(nextItems);
    }

    return result;
  }, []);

  const removeItem = useCallback((productId: number): CartItem | undefined => {
    const snapshot = getCartSnapshot();
    const removed = snapshot.find((item) => item.productId === productId);
    commitCart(removeCartItem(snapshot, productId));
    return removed;
  }, []);

  const updateItemQuantity = useCallback(
    (productId: number, quantity: number) => {
      commitCart(updateCartQuantity(getCartSnapshot(), productId, quantity));
    },
    []
  );

  /**
   * Restaura líneas eliminadas (acción "Deshacer") respetando las cantidades
   * que ya tenía cada producto en el carrito.
   */
  const restoreItems = useCallback((restored: CartItem[]) => {
    if (restored.length === 0) return;

    const snapshot = getCartSnapshot();
    const next = [...snapshot];

    for (const item of restored) {
      const index = next.findIndex((entry) => entry.productId === item.productId);
      if (index === -1) {
        next.push(item);
        continue;
      }
      const limit = resolveQuantityLimit(item.maxStock ?? next[index].maxStock);
      const quantity = Math.min(next[index].quantity + item.quantity, limit);
      next[index] = { ...next[index], quantity };
    }

    commitCart(next);
  }, []);

  const clearCart = useCallback(() => commitCart([]), []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totalItems: cartItemCount(items),
      subtotal: cartSubtotal(items),
      isOpen,
      openCart,
      closeCart,
      addItem,
      removeItem,
      restoreItems,
      updateItemQuantity,
      clearCart,
    }),
    [
      items,
      isOpen,
      openCart,
      closeCart,
      addItem,
      removeItem,
      restoreItems,
      updateItemQuantity,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart debe usarse dentro de CartProvider");
  }
  return context;
}
