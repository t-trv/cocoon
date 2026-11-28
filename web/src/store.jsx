import { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api";

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

const load = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};

export function StoreProvider({ children }) {
  const [user, setUser] = useState(() => load("user", null));
  const [cart, setCart] = useState(() => load("cart", [])); // [{product, quantity}]

  useEffect(() => localStorage.setItem("cart", JSON.stringify(cart)), [cart]);

  const auth = async (path, body) => {
    const data = await api(path, { method: "POST", body });
    localStorage.setItem("token", data.access_token);
    localStorage.setItem("user", JSON.stringify(data.user));
    setUser(data.user);
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  const addToCart = (product, quantity = 1) =>
    setCart((c) =>
      c.some((i) => i.product.id === product.id)
        ? c.map((i) => (i.product.id === product.id ? { ...i, quantity: i.quantity + quantity } : i))
        : [...c, { product, quantity }],
    );
  const setQty = (id, quantity) =>
    setCart((c) => (quantity < 1 ? c.filter((i) => i.product.id !== id) : c.map((i) => (i.product.id === id ? { ...i, quantity } : i))));
  const clearCart = () => setCart([]);

  return (
    <Ctx.Provider
      value={{
        user,
        isAdmin: user?.role === "admin",
        login: (b) => auth("/auth/login", b),
        register: (b) => auth("/auth/register", b),
        logout,
        cart,
        addToCart,
        setQty,
        clearCart,
        count: cart.reduce((s, i) => s + i.quantity, 0),
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
