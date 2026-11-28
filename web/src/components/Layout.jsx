import { useEffect, useState } from "react";
import { ShoppingCart, User } from "lucide-react";
import { m } from "motion/react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useStore } from "../store";
import Footer, { ContactButton } from "./Footer";

const nav = [
  ["/san-pham", "Sản phẩm"],
  ["/khuyen-mai", "Khuyến mãi"],
  ["/bai-viet", "Bài viết"],
];

export default function Layout() {
  const { user, count } = useStore();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const linkCls = ({ isActive }) => (isActive ? "text-clay-dark" : "hover:text-clay-dark");

  useEffect(() => setOpen(false), [pathname]);

  // Icon tròn: chưa đăng nhập → icon người trống tới /dang-nhap; đã đăng nhập → chữ cái đầu tên tới /me
  const account = (
    <NavLink to={user ? "/me" : "/dang-nhap"} aria-label={user ? "Tài khoản của tôi" : "Đăng nhập"} title={user ? user.full_name : "Đăng nhập"}
      className={({ isActive }) => `w-9 h-9 rounded-full grid place-items-center border ${isActive ? "border-clay-dark text-clay-dark" : "border-ink/30 hover:border-clay-dark hover:text-clay-dark"} ${user ? "bg-clay text-white border-clay font-semibold" : ""}`}>
      {user ? user.full_name.trim().charAt(0).toUpperCase() : <User size={18} strokeWidth={1.6} />}
    </NavLink>
  );

  const cart = (
    <NavLink to="/gio-hang" aria-label={`Giỏ hàng, ${count} sản phẩm`} className={({ isActive }) => `relative p-1 ${isActive ? "text-clay-dark" : "hover:text-clay-dark"}`}>
      <ShoppingCart size={24} strokeWidth={1.6} />
      {count > 0 && (
        <m.span key={count} className="absolute -top-1 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-clay text-white text-[11px] font-semibold leading-[18px] text-center"
          initial={{ scale: 1.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 18 }}>
          {count}
        </m.span>
      )}
    </NavLink>
  );

  return (
    <>
      <div className="bg-ink text-cream text-xs md:text-sm text-center py-2 px-4">Tận hưởng giao hàng miễn phí toàn quốc với hoá đơn từ 99.000đ</div>
      <header className="border-b border-ink/10 bg-cream relative">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 md:h-[68px] grid grid-cols-[1fr_auto_1fr] items-center text-base">
          <button className="md:hidden justify-self-start p-2 -ml-2" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
          <nav className="hidden md:flex gap-6">
            {nav.map(([to, label]) => <NavLink key={to} to={to} className={linkCls}>{label}</NavLink>)}
          </nav>
          <Link to="/" aria-label="Cocoon" className="justify-self-center"><img src="/images/logo.svg" alt="Cocoon" className="h-10 md:h-12" /></Link>
          <nav className="flex gap-5 justify-self-end items-center">
            {account}
            {cart}
          </nav>
        </div>
        {open && (
          <nav className="md:hidden absolute left-0 right-0 top-full z-30 bg-cream border-b border-ink/10 shadow-lg px-6 py-4 flex flex-col gap-4 text-lg">
            {nav.map(([to, label]) => <NavLink key={to} to={to} className={linkCls}>{label}</NavLink>)}
          </nav>
        )}
      </header>
      <m.main key={pathname} className="min-h-[70vh]" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: "easeOut" }}>
        <Outlet />
      </m.main>
      <Footer />
      <ContactButton />
    </>
  );
}
