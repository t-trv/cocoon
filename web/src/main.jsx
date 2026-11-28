import { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import "./index.css";
import { StoreProvider, useStore } from "./store";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Products from "./pages/Products";
import ProductDetail from "./pages/ProductDetail";
import Posts from "./pages/Posts";
import PostDetail from "./pages/PostDetail";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Orders from "./pages/Orders";
import Me from "./pages/Me";
import { Login, Register } from "./pages/AuthPages";

const Admin = lazy(() => import("./pages/Admin"));

function RequireRole({ role, children }) {
  const { user } = useStore();
  const { pathname } = useLocation();
  if (!user) return <Navigate to="/dang-nhap" replace state={{ from: pathname }} />;
  return !role || user.role === role ? children : <Navigate to="/" replace />;
}

createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <StoreProvider>
     <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">
      <Suspense fallback={null}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="san-pham" element={<Products />} />
            <Route path="khuyen-mai" element={<Products promo />} />
            <Route path="san-pham/:slug" element={<ProductDetail />} />
            <Route path="bai-viet" element={<Posts />} />
            <Route path="bai-viet/:slug" element={<PostDetail />} />
            <Route path="gio-hang" element={<Cart />} />
            <Route path="thanh-toan" element={<RequireRole><Checkout /></RequireRole>} />
            <Route path="me" element={<RequireRole><Me /></RequireRole>} />
            <Route path="don-hang" element={<RequireRole><Orders /></RequireRole>} />
            <Route path="dang-nhap" element={<Login />} />
            <Route path="dang-ky" element={<Register />} />
            <Route path="admin" element={<RequireRole role="admin"><Admin /></RequireRole>} />
          </Route>
        </Routes>
      </Suspense>
      </MotionConfig>
     </LazyMotion>
    </StoreProvider>
  </BrowserRouter>,
);
