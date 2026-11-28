import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, SlidersHorizontal, X } from "lucide-react";
import { useDebounce, useFetch } from "../hooks";
import ProductCard from "../components/ProductCard";

function FilterDrawer({ open, onClose, options, value, onSelect }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  // Luôn render, ẩn bằng CSS (invisible + pointer-events-none) để không chặn thao tác khi đóng.
  // Portal ra body vì <main> có transform (hiệu ứng chuyển trang) sẽ làm lệch `position: fixed`.
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Lọc sản phẩm" aria-hidden={!open} onClick={onClose}
      className={`fixed inset-0 z-50 md:hidden bg-ink/50 transition-[opacity,visibility] duration-300 ${open ? "opacity-100 visible" : "opacity-0 invisible pointer-events-none"}`}>
      <div onClick={(e) => e.stopPropagation()}
        className={`absolute bottom-0 inset-x-0 bg-cream rounded-t-2xl px-6 pt-5 pb-8 max-h-[80vh] overflow-y-auto transition-transform duration-300 ease-out ${open ? "translate-y-0" : "translate-y-full"}`}>
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-serif text-2xl text-ink">Loại sản phẩm</h2>
          <button onClick={onClose} aria-label="Đóng" className="p-2 -mr-2"><X size={22} /></button>
        </div>
        <ul>
          {options.map((o) => (
            <li key={o.slug}>
              <button onClick={() => onSelect(o.slug)}
                className={`w-full flex items-center justify-between py-4 border-b border-ink/10 text-lg ${value === o.slug ? "text-clay-dark font-semibold" : ""}`}>
                {o.name}
                {value === o.slug && <Check size={20} />}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>,
    document.body,
  );
}

export default function Products({ promo = false }) {
  const [category, setCategory] = useState("");
  const [q, setQ] = useState("");
  const [drawer, setDrawer] = useState(false);
  const { data: categories } = useFetch("/categories");
  const search = useDebounce(q.trim(), 500); // chỉ gọi API sau khi ngừng gõ 500ms
  const params = new URLSearchParams({ ...(category && { category }), ...(search && { q: search }), ...(promo && { promo: "true" }) });
  const { data: products, loading } = useFetch(`/products?${params}`);
  const options = [{ slug: "", name: "Tất cả" }, ...(categories ?? [])];
  const current = options.find((c) => c.slug === category);

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-10 md:py-12">
      <h1 className="font-serif text-4xl text-ink mb-8">{promo ? "Khuyến mãi" : "Sản phẩm"}</h1>
      {promo && <img src="/images/banners/black-friday.jpg" alt="Đại tiệc Black Friday, combo 2 giảm 45%" className="w-full mb-8" />}
      <div className="flex gap-3 mb-8 items-center">
        <input className="input flex-1 md:flex-none md:!w-64" placeholder="Tìm sản phẩm..." value={q} onChange={(e) => setQ(e.target.value)} />
        <button onClick={() => setDrawer(true)} aria-label="Lọc theo loại sản phẩm"
          className="md:hidden relative shrink-0 flex items-center gap-2 border border-ink/20 bg-white px-4 py-3 rounded-[4px] text-sm">
          <SlidersHorizontal size={18} /> Lọc
          {category && <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-clay" />}
        </button>
        <div className="hidden md:flex flex-wrap gap-3">
          {options.map((c) => (
            <button key={c.slug} onClick={() => setCategory(c.slug)}
              className={`px-4 py-2 text-sm border rounded-[4px] ${category === c.slug ? "bg-ink text-white border-ink" : "border-ink/20 hover:border-ink"}`}>
              {c.name}
            </button>
          ))}
        </div>
      </div>
      {category && current && (
        <p className="md:hidden -mt-4 mb-6 text-sm">Loại: <b>{current.name}</b> · <button className="underline" onClick={() => setCategory("")}>Xoá lọc</button></p>
      )}
      <FilterDrawer open={drawer} onClose={() => setDrawer(false)} options={options} value={category}
        onSelect={(slug) => { setCategory(slug); setDrawer(false); }} />
      {!loading && !products?.length && <p className="text-ink/60">Không có sản phẩm phù hợp.</p>}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
        {products?.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}
      </div>
    </div>
  );
}
