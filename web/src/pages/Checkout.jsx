import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, vnd } from "../api";
import { useStore } from "../store";
import { totals } from "./Cart";

const PAYMENTS = [["cod", "Thanh toán khi nhận hàng (COD)"], ["qr", "Thanh toán bằng mã QR"]];

export default function Checkout() {
  const { user, cart, clearCart } = useStore();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: user.full_name, phone: "", address: "", note: "", payment_method: "cod" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { subtotal, ship, total } = totals(cart);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  if (!cart.length) return <p className="p-16 text-center">Giỏ hàng trống. <Link to="/san-pham" className="underline">Xem sản phẩm</Link></p>;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const order = await api("/orders", { method: "POST", body: { ...form, items: cart.map((i) => ({ product_id: i.product.id, quantity: i.quantity })) } });
      clearCart();
      navigate("/don-hang", { state: { placed: order.id, method: order.payment_method } });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 md:py-12">
      <h1 className="font-serif text-4xl mb-6">Thanh toán</h1>
      <div className="grid md:grid-cols-[1fr_340px] gap-10">
        <form onSubmit={submit} className="space-y-4">
          <h2 className="font-serif text-xl">Thông tin nhận hàng</h2>
          <input required className="input" placeholder="Họ tên" value={form.full_name} onChange={set("full_name")} />
          <input required type="tel" inputMode="tel" pattern="[0-9+ ]{8,20}" title="Số điện thoại từ 8 chữ số" className="input" placeholder="Số điện thoại" value={form.phone} onChange={set("phone")} />
          <input required minLength={5} className="input" placeholder="Địa chỉ nhận hàng" value={form.address} onChange={set("address")} />
          <textarea className="input" rows={3} placeholder="Ghi chú (không bắt buộc)" value={form.note} onChange={set("note")} />
          <h2 className="font-serif text-xl pt-2">Phương thức thanh toán</h2>
          {PAYMENTS.map(([value, label]) => (
            <label key={value} className={`flex items-center gap-3 border p-4 text-sm cursor-pointer ${form.payment_method === value ? "border-ink" : "border-ink/30"}`}>
              <input type="radio" name="payment_method" value={value} checked={form.payment_method === value} onChange={set("payment_method")} /> {label}
            </label>
          ))}
          {form.payment_method === "qr" && <p className="text-xs text-ink/60">Mã QR thanh toán sẽ hiển thị sau khi bạn đặt hàng.</p>}
          {error && <p className="text-sm text-red-700">{error}</p>}
          <button disabled={busy} className="btn w-full">{busy ? "Đang đặt hàng..." : `Đặt hàng — ${vnd(total)}`}</button>
        </form>
        <aside className="bg-white p-5 h-fit text-sm">
          <h2 className="font-serif text-xl mb-3">Đơn hàng ({cart.length})</h2>
          <ul className="space-y-3">
            {cart.map(({ product: p, quantity }) => (
              <li key={p.id} className="flex gap-3">
                <img src={p.image_url} alt="" className="w-14 h-14 object-cover bg-sand" />
                <div className="flex-1"><div className="line-clamp-2">{p.name}</div><div className="text-ink/60">× {quantity}</div></div>
                <div>{vnd(p.sale_price * quantity)}</div>
              </li>
            ))}
          </ul>
          <div className="mt-4 pt-3 border-t border-ink/10 space-y-2">
            <div className="flex justify-between"><span>Tạm tính</span><span>{vnd(subtotal)}</span></div>
            <div className="flex justify-between"><span>Phí giao hàng</span><span>{ship ? vnd(ship) : "Miễn phí"}</span></div>
            <div className="flex justify-between text-base font-medium"><span>Tổng</span><span>{vnd(total)}</span></div>
          </div>
        </aside>
      </div>
    </div>
  );
}
