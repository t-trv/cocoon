import { Link } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { vnd } from "../api";
import { useFetch } from "../hooks";
import { useStore } from "../store";
import ProductCard from "../components/ProductCard";

export const FREE_SHIP_FROM = 99000;
export const SHIP_FEE = 30000;

export function totals(cart) {
  const subtotal = cart.reduce((s, i) => s + i.product.sale_price * i.quantity, 0);
  const ship = subtotal === 0 || subtotal >= FREE_SHIP_FROM ? 0 : SHIP_FEE;
  return { subtotal, ship, total: subtotal + ship };
}

export default function Cart() {
  const { cart, setQty } = useStore();
  const { data: all } = useFetch("/products");
  const { subtotal, ship, total } = totals(cart);
  const suggestions = (all || []).filter((p) => !cart.some((i) => i.product.id === p.id)).slice(0, 4);

  if (!cart.length)
    return (
      <div className="p-16 text-center">
        <p>Giỏ hàng trống.</p>
        <Link to="/san-pham" className="btn mt-6">Mua sắm ngay</Link>
      </div>
    );

  const missing = FREE_SHIP_FROM - subtotal;
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 md:py-12">
      <h1 className="font-serif text-4xl mb-6">Giỏ hàng</h1>
      <div className="grid lg:grid-cols-[1fr_340px] gap-10">
        <div>
          <div className="bg-sand p-4 text-sm mb-4">
            {missing > 0 ? <>Mua thêm <b>{vnd(missing)}</b> để được miễn phí giao hàng</> : <>Đơn hàng của bạn được <b>miễn phí giao hàng</b></>}
            <div className="mt-2 h-1.5 bg-white"><div className="h-full bg-clay transition-all" style={{ width: `${Math.min(100, (subtotal / FREE_SHIP_FROM) * 100)}%` }} /></div>
          </div>
          {cart.map(({ product: p, quantity }) => (
            <div key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4 border-b border-ink/10">
              <Link to={`/san-pham/${p.slug}`}><img src={p.image_url} alt="" className="w-20 h-20 object-cover bg-sand" /></Link>
              <div className="flex-1 min-w-[140px] text-sm">
                <Link to={`/san-pham/${p.slug}`} className="hover:text-clay-dark">{p.name}</Link>
                <div className="text-ink/60">{vnd(p.sale_price)}{p.sale_price < p.price && <span className="ml-2 line-through text-ink/40">{vnd(p.price)}</span>}</div>
              </div>
              <div className="flex items-center border border-ink/20">
                <button className="px-3 py-1" aria-label="Giảm" onClick={() => setQty(p.id, quantity - 1)}>−</button>
                <span className="px-3 text-sm">{quantity}</span>
                <button className="px-3 py-1" aria-label="Tăng" onClick={() => setQty(p.id, quantity + 1)}>+</button>
              </div>
              <div className="w-28 text-right text-sm">{vnd(p.sale_price * quantity)}</div>
              <button aria-label="Xoá khỏi giỏ" title="Xoá" onClick={() => setQty(p.id, 0)} className="p-2 text-ink/50 hover:text-clay-dark"><Trash2 size={18} /></button>
            </div>
          ))}
          <Link to="/san-pham" className="inline-block mt-4 text-sm underline">← Tiếp tục mua sắm</Link>
        </div>
        <aside className="bg-white p-5 h-fit text-sm space-y-2 lg:sticky lg:top-6">
          <h2 className="font-serif text-xl mb-2">Tóm tắt đơn hàng</h2>
          <div className="flex justify-between"><span>Tạm tính</span><span>{vnd(subtotal)}</span></div>
          <div className="flex justify-between"><span>Phí giao hàng</span><span>{ship ? vnd(ship) : "Miễn phí"}</span></div>
          <div className="flex justify-between text-base font-medium border-t border-ink/10 pt-3"><span>Tổng</span><span>{vnd(total)}</span></div>
          <p className="text-ink/50">Thanh toán khi nhận hàng (COD)</p>
          <Link to="/thanh-toan" className="btn w-full mt-3">Thanh toán</Link>
        </aside>
      </div>
      {suggestions.length > 0 && (
        <section className="mt-16">
          <h2 className="font-serif text-2xl mb-6">Có thể bạn cũng thích</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">{suggestions.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}</div>
        </section>
      )}
    </div>
  );
}
