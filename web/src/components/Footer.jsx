import { useState } from "react";
import { Link } from "react-router-dom";
import { Phone } from "lucide-react";
import { api } from "../api";

// Thông tin liên hệ hiển thị ở footer và nút "Liên hệ" — sửa tại đây
export const HOTLINE = { label: "1900 9300", tel: "19009300" };
export const EMAIL = "we@cocoonvietnam.com";

function Newsletter() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState({ status: "idle", message: "" });
  const submit = async (e) => {
    e.preventDefault();
    setState({ status: "busy", message: "" });
    try {
      await api("/subscribe", { method: "POST", body: { email } });
      setEmail("");
      setState({ status: "ok", message: "Cảm ơn bạn đã đăng ký!" });
    } catch (err) {
      setState({ status: "error", message: err.message });
    }
  };
  return (
    <form onSubmit={submit} className="max-w-md">
      <h3 className="font-serif text-xl text-ink">Đăng ký để nhận thông tin khuyến mãi sớm nhất</h3>
      <div className="mt-3 flex gap-2">
        <input required type="email" className="input flex-1" placeholder="Email của bạn" aria-label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <button disabled={state.status === "busy"} className="btn !px-5">Đăng ký</button>
      </div>
      {state.message && <p role="status" className={`mt-2 text-sm ${state.status === "error" ? "text-red-700" : "text-clay-dark"}`}>{state.message}</p>}
    </form>
  );
}

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-ink/10 bg-sand/60">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-10 grid md:grid-cols-[1.2fr_1fr_1fr] gap-10 text-sm">
        <Newsletter />
        <div>
          <h3 className="font-medium text-ink mb-3">Khám phá</h3>
          <ul className="space-y-2">
            <li><Link to="/san-pham" className="hover:text-clay-dark">Sản phẩm</Link></li>
            <li><Link to="/khuyen-mai" className="hover:text-clay-dark">Khuyến mãi</Link></li>
            <li><Link to="/bai-viet" className="hover:text-clay-dark">Bài viết</Link></li>
            <li><Link to="/don-hang" className="hover:text-clay-dark">Đơn hàng của tôi</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="font-medium text-ink mb-3">Liên hệ</h3>
          <p>Điện thoại: <a href={`tel:${HOTLINE.tel}`} className="hover:text-clay-dark">{HOTLINE.label}</a></p>
          <p>Email: <a href={`mailto:${EMAIL}`} className="hover:text-clay-dark">{EMAIL}</a></p>
          <p className="mt-3 text-ink/60">Giao hàng miễn phí toàn quốc với hoá đơn từ 99.000đ. Thanh toán khi nhận hàng.</p>
        </div>
      </div>
      <div className="border-t border-ink/10">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-ink/60">
          <div className="flex items-center gap-5">
            <img src="/images/certs/vegan.svg" alt="The Vegan Society" className="h-10 w-auto" />
            <img src="/images/certs/cfi.png" alt="Cruelty Free International" className="h-10 w-auto" />
            <img src="/images/certs/bct.png" alt="Đã thông báo Bộ Công Thương" className="h-10 w-auto" />
          </div>
          <span>© Cocoon Original Vietnam</span>
        </div>
      </div>
    </footer>
  );
}

// Nút gọi nhanh luôn nằm góc phải màn hình
export function ContactButton() {
  return (
    <a href={`tel:${HOTLINE.tel}`} aria-label={`Liên hệ ${HOTLINE.label}`} className="fixed right-3 bottom-24 md:right-4 md:bottom-6 z-30 flex items-center justify-center gap-2 bg-cream border border-ink/15 shadow-md rounded-full w-11 h-11 md:w-auto md:h-auto md:pl-3 md:pr-4 md:py-2 text-sm hover:text-clay-dark">
      <Phone size={18} /> <span className="hidden md:inline">Liên hệ</span>
    </a>
  );
}
