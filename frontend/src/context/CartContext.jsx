import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { api, getErrorMessage } from '../services/api';

const CART_STORAGE_KEY = 'ponpickle_cart_v1';

const CartContext = createContext(null);

const readStoredCart = () => {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export function CartProvider({ children }) {
  const [items, setItems] = useState(readStoredCart);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [storeConfig, setStoreConfig] = useState({
    deliveryCharge: 60,
    freeDeliveryThreshold: 999,
    contactPhone: '9361490993',
    razorpayEnabled: false,
    razorpayKeyId: '',
  });
  const [validationState, setValidationState] = useState({
    loading: false,
    error: '',
    verifiedSummary: null,
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  useEffect(() => {
    api
      .get('/config/public')
      .then((res) => setStoreConfig((prev) => ({ ...prev, ...res.data })))
      .catch(() => {});
  }, []);

  const addToCart = useCallback((product, selectedWeightObj, quantity = 1) => {
    const weightOption =
      selectedWeightObj ||
      product.weights?.find((w) => w.isAvailable !== false && w.stock > 0) ||
      product.weights?.[0];

    if (!weightOption) return;

    setItems((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === product._id && i.weight === weightOption.weight
      );
      if (idx > -1) {
        const updated = [...prev];
        const maxStock = weightOption.stock ?? 50;
        const nextQty = Math.min(maxStock || 50, updated[idx].quantity + quantity);
        updated[idx] = {
          ...updated[idx],
          quantity: nextQty,
          price: weightOption.price,
          stock: weightOption.stock,
          weights: product.weights,
        };
        return updated;
      }

      return [
        ...prev,
        {
          productId: product._id,
          slug: product.slug,
          name: product.name,
          image: product.images?.[0]?.url || '',
          weight: weightOption.weight,
          price: weightOption.price,
          stock: weightOption.stock,
          weights: product.weights || [],
          quantity,
        },
      ];
    });
  }, []);

  const removeFromCart = useCallback((productId, weight) => {
    setItems((prev) =>
      prev.filter((i) => !(i.productId === productId && i.weight === weight))
    );
  }, []);

  const updateQuantity = useCallback((productId, weight, newQty) => {
    if (newQty <= 0) {
      setItems((prev) =>
        prev.filter((i) => !(i.productId === productId && i.weight === weight))
      );
      return;
    }
    setItems((prev) =>
      prev.map((i) => {
        if (i.productId === productId && i.weight === weight) {
          const maxStock = typeof i.stock === 'number' && i.stock > 0 ? i.stock : 50;
          return { ...i, quantity: Math.min(maxStock, newQty) };
        }
        return i;
      })
    );
  }, []);

  const changeItemWeight = useCallback((productId, oldWeight, newWeight) => {
    if (oldWeight === newWeight) return;
    setItems((prev) => {
      const targetItem = prev.find((i) => i.productId === productId && i.weight === oldWeight);
      if (!targetItem) return prev;
      const newWeightObj = (targetItem.weights || []).find((w) => w.weight === newWeight);
      if (!newWeightObj || newWeightObj.isAvailable === false || newWeightObj.stock <= 0) {
        return prev;
      }

      const existingSameWeight = prev.find(
        (i) => i.productId === productId && i.weight === newWeight
      );

      if (existingSameWeight) {
        return prev
          .filter((i) => !(i.productId === productId && i.weight === oldWeight))
          .map((i) =>
            i.productId === productId && i.weight === newWeight
              ? {
                  ...i,
                  quantity: Math.min(newWeightObj.stock, i.quantity + targetItem.quantity),
                  price: newWeightObj.price,
                  stock: newWeightObj.stock,
                }
              : i
          );
      }

      return prev.map((i) =>
        i.productId === productId && i.weight === oldWeight
          ? {
              ...i,
              weight: newWeight,
              price: newWeightObj.price,
              stock: newWeightObj.stock,
              quantity: Math.min(newWeightObj.stock, i.quantity),
            }
          : i
      );
    });
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setValidationState({ loading: false, error: '', verifiedSummary: null });
  }, []);

  const validateCartWithBackend = useCallback(async () => {
    if (items.length === 0) {
      setValidationState({ loading: false, error: '', verifiedSummary: null });
      return null;
    }
    setValidationState((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      const payload = {
        items: items.map((i) => ({
          productId: i.productId,
          weight: i.weight,
          quantity: i.quantity,
        })),
      };
      const { data } = await api.post('/orders/validate-cart', payload);

      // Sync latest backend prices & stock back into local cart items
      setItems((prev) =>
        prev.map((localItem) => {
          const matched = data.items.find(
            (v) => v.product === localItem.productId && v.weight === localItem.weight
          );
          if (!matched) return localItem;
          return {
            ...localItem,
            name: matched.productName,
            image: matched.productImage || localItem.image,
            price: matched.unitPrice,
            stock: matched.availableStock,
          };
        })
      );

      setValidationState({ loading: false, error: '', verifiedSummary: data });
      return data;
    } catch (err) {
      const msg = getErrorMessage(err, 'Unable to verify cart availability.');
      setValidationState({ loading: false, error: msg, verifiedSummary: null });
      throw new Error(msg);
    }
  }, [items]);

  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, i) => sum + Number(i.price || 0) * Number(i.quantity || 0), 0);
    const deliveryCharge =
      subtotal === 0
        ? 0
        : storeConfig.freeDeliveryThreshold > 0 && subtotal >= storeConfig.freeDeliveryThreshold
          ? 0
          : Number(storeConfig.deliveryCharge || 0);
    const grandTotal = subtotal + deliveryCharge;
    const itemCount = items.reduce((sum, i) => sum + Number(i.quantity || 0), 0);
    return { subtotal, deliveryCharge, grandTotal, itemCount };
  }, [items, storeConfig]);

  return (
    <CartContext.Provider
      value={{
        items,
        isDrawerOpen,
        setIsDrawerOpen,
        addToCart,
        removeFromCart,
        updateQuantity,
        changeItemWeight,
        clearCart,
        validateCartWithBackend,
        validationState,
        storeConfig,
        ...totals,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
