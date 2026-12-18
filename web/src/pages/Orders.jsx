import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { BANK, vietQRPayload } from "../vietqr";
import { Link, useLocation } from "react-router-dom";
import { api, vnd } from "../api";
import { useFetch } from "../hooks";

export const STATUS = { pending: "Chờ duyệt", approved: "Đã duyệt", cancelled: "Đã huỷ" };
export const PAYMENT = { cod: "Thanh toán khi nhận hàng", qr: "Thanh toán bằng mã QR" };
export const orderCode = (id) => `COCOON${String(id).padStart(6, "0")}`;
const STEPS = ["Đã đặt", "Đã duyệt"];

function Progress({ status }) {
  if (status === "cancelled") return <span className="text-red-700">Đã huỷ</span>;
  const done = status === "approved" ? 2 : 1;
  return (
    <div className="flex items-center gap-2 text-xs">
      {STEPS.map((s, i) => (
        <span key={s} className="flex items-center gap-2">
          <span className={`w-2.5 h-2.5 rounded-full ${i < done ? "bg-clay" : "bg-ink/20"}`} />
          <span className={i < done ? "text-ink" : "text-ink/40"}>{s}</span>
          {i < STEPS.length - 1 && <span className="w-6 h-px bg-ink/20" />}
        </span>
      ))}
    </div>
  );
}

function PayQR({ order }) {
  const code = orderCode(order.id);
  return (
    <div className="mt-4 flex flex-col sm:flex-row items-center gap-4 bg-sand p-4">
      <div className="bg-white p-3"><QRCodeSVG value={vietQRPayload(order.total, code)} size={160} /></div>
      <div className="text-center sm:text-left">
        <div className="font-medium">Quét mã QR để thanh toán</div>
        <div className="text-ink/70">{BANK.name} · STK <b>{BANK.account}</b></div>
        <div className="text-ink/70">Số tiền: <b>{vnd(order.total)}</b></div>
        <div className="text-ink/70">Nội dung: <b>{code}</b></div>
      </div>
    </div>
  );
}

export default function Orders() {
  const { state } = useLocation();
  const [version, setVersion] = useState(0);
  const { data: orders } = useFetch(`/orders/me?v=${version}`);
  const cancel = async (id) => {
    if (!confirm(`Huỷ đơn #${id}?`)) return;
    try {
      await api(`/orders/${id}/cancel`, { method: "POST" });
      setVersion((v) => v + 1);
    } catch (e) {
      alert(e.message);
    }
  };
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 md:py-12">
      <h1 className="font-serif text-4xl mb-6">Đơn hàng của tôi</h1>
      {state?.placed && (
        <div className="bg-sand p-4 mb-6 text-sm">
          <b>Đặt hàng thành công!</b> Đơn #{state.placed} đang chờ duyệt.{state.method === "qr" ? " Vui lòng quét mã QR bên dưới để thanh toán." : " Bạn thanh toán khi nhận hàng."}
        </div>
      )}
      {orders && !orders.length && (
        <p className="text-ink/60">Bạn chưa có đơn hàng nào. <Link to="/san-pham" className="underline">Mua sắm ngay</Link></p>
      )}
      {orders?.map((o) => (
        <div key={o.id} className="border border-ink/10 bg-white p-5 mb-4 text-sm">
          <div className="flex flex-wrap justify-between gap-2 font-medium">
            <span>Đơn #{o.id} · {new Date(o.created_at).toLocaleDateString("vi-VN")}</span>
            <Progress status={o.status} />
          </div>
          <ul className="mt-4 space-y-3">
            {o.items.map((i, k) => (
              <li key={k} className="flex gap-3 items-center">
                {i.image_url ? <img src={i.image_url} alt="" className="w-14 h-14 object-cover bg-sand" /> : <div className="w-14 h-14 bg-sand" />}
                <div className="flex-1"><div>{i.name}</div><div className="text-ink/60">{vnd(i.price)} × {i.quantity}</div></div>
                <div>{vnd(i.price * i.quantity)}</div>
              </li>
            ))}
          </ul>
          <div className="mt-4 pt-3 border-t border-ink/10 text-ink/70">
            <div>Giao tới: {o.full_name} · {o.phone}</div>
            <div>{o.address}</div>
            <div>{PAYMENT[o.payment_method]}</div>
          </div>
          {o.payment_method === "qr" && o.status !== "cancelled" && <PayQR order={o} />}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-ink/60">Phí giao hàng: {o.shipping_fee ? vnd(o.shipping_fee) : "Miễn phí"}</div>
            <div>Tổng: <b>{vnd(o.total)}</b></div>
          </div>
          {o.status === "pending" && <button onClick={() => cancel(o.id)} className="mt-3 underline text-red-700">Huỷ đơn</button>}
        </div>
      ))}
    </div>
  );
}
