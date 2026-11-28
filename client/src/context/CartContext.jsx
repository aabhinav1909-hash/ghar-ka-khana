import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { todayDateStr } from '../utils/formatters';

const CartContext = createContext(null);
const STORAGE_KEY = 'gkk_cart_v1';

function loadInitialCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { items: [], fulfillmentType: 'delivery' };
    const parsed = JSON.parse(raw);
    return {
      items: Array.isArray(parsed.items) ? parsed.items : [],
      fulfillmentType: parsed.fulfillmentType === 'pickup' ? 'pickup' : 'delivery',
    };
  } catch {
    return { items: [], fulfillmentType: 'delivery' };
  }
}

export function CartProvider({ children }) {
  const initial = loadInitialCart();
  const [items, setItems] = useState(initial.items);
  const [fulfillmentType, setFulfillmentType] = useState(initial.fulfillmentType);

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ items, fulfillmentType })
    );
  }, [items, fulfillmentType]);

  const addItem = (product, quantity = 1) => {
    if (!product || !product._id) return;
    if (!product.isAvailable || !product.orderingEnabled || product.isSoldOut) {
      toast.error(`${product.name} is currently unavailable.`);
      return;
    }

    const minQty = Math.max(1, Number(product.minOrderQty || 1));
    const qtyToAdd = Math.max(minQty, Number(quantity || 1));

    setItems((prev) => {
      const idx = prev.findIndex((i) => i.productId === product._id);
      if (idx > -1) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantity: updated[idx].quantity + Number(quantity || 1),
        };
        return updated;
      }
      return [
        ...prev,
        {
          productId: product._id,
          name: product.name,
          price: Number(product.price),
          unit: product.unit || 'pack',
          image: product.images?.[0]?.url || '',
          minOrderQty: minQty,
          advanceOrderRequired: Boolean(product.advanceOrderRequired),
          advanceOrderDays: Number(product.advanceOrderDays || 0),
          earliestAvailableDate: product.earliestAvailableDate || todayDateStr(),
          quantity: qtyToAdd,
        },
      ];
    });
    toast.success(`Added ${product.name} to your basket`);
  };

  const updateQuantity = (productId, nextQty) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId) return item;
          const clamped = Math.max(item.minOrderQty || 1, Number(nextQty));
          return { ...item, quantity: clamped };
        })
    );
  };

  const removeItem = (productId) => {
    setItems((prev) => prev.filter((item) => item.productId !== productId));
  };

  const clearCart = () => {
    setItems([]);
  };

  const summary = useMemo(() => {
    const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
    const subtotal = Number(
      items.reduce((sum, i) => sum + i.price * i.quantity, 0).toFixed(2)
    );
    const maxAdvanceDays = items.reduce(
      (max, i) => (i.advanceOrderRequired ? Math.max(max, i.advanceOrderDays || 1) : max),
      0
    );
    return { itemCount, subtotal, maxAdvanceDays };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        fulfillmentType,
        setFulfillmentType,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        ...summary,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
