import React, { createContext, useContext, useState, useCallback } from "react";
import type { CartItem, MenuItem, ComboItem, DrinkItem } from "./mock-data";

interface CartContextType {
  items: CartItem[];
  addItem: (item: MenuItem, restaurantId: string, restaurantName: string) => void;
  addCombo: (combo: ComboItem, restaurantId: string, restaurantName: string) => void;
  addDrink: (drink: DrinkItem, restaurantId: string, restaurantName: string) => void;
  removeItem: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>([]);

  const addItem = useCallback((item: MenuItem, restaurantId: string, restaurantName: string) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing) {
        return prev.map((i) => (i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { ...item, quantity: 1, restaurantId, restaurantName }];
    });
  }, []);

  const addCombo = useCallback((combo: ComboItem, restaurantId: string, restaurantName: string) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.id === combo.id);
      if (existing) {
        return prev.map((i) => (i.id === combo.id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, {
        id: combo.id,
        name: combo.name,
        description: combo.description,
        price: combo.comboPrice,
        image: combo.image,
        category: "Combo",
        available: true,
        popular: combo.popular,
        quantity: 1,
        restaurantId,
        restaurantName,
        isCombo: true,
      }];
    });
  }, []);

  const addDrink = useCallback((drink: DrinkItem, restaurantId: string, restaurantName: string) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.id === drink.id);
      if (existing) {
        return prev.map((i) => (i.id === drink.id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, {
        id: drink.id,
        name: drink.name,
        description: drink.description,
        price: drink.price,
        image: drink.image,
        category: "Drinks",
        available: true,
        popular: drink.popular,
        quantity: 1,
        restaurantId,
        restaurantName,
        isDrink: true,
      }];
    });
  }, []);

  const removeItem = useCallback((itemId: string) => {
    setItems((prev) => prev.filter((i) => i.id !== itemId));
  }, []);

  const updateQuantity = useCallback((itemId: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.id !== itemId));
    } else {
      setItems((prev) => prev.map((i) => (i.id === itemId ? { ...i, quantity } : i)));
    }
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, addItem, addCombo, addDrink, removeItem, updateQuantity, clearCart, totalItems, subtotal }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider");
  return context;
};
