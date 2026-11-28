import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, Minus, Plus, Share2, Star } from "lucide-react";
import { api, compact, vnd } from "../api";
import { useFetch } from "../hooks";
import { useStore } from "../store";
import ProductCard from "../components/ProductCard";

const SKIN_TYPES = ["Da dầu", "Da khô", "Da hỗn hợp", "Da nhạy cảm", "Da thường"];
const PAGE = 5;

export default function ProductDetail() {
  const { slug } = useParams();
  return <Detail key={slug} slug={slug} />; // đổi sản phẩm → reset toàn bộ state
}

function Detail({ slug }) {
  const { data: p, error } = useFetch(`/products/${slug}`);
  const { addToCart } = useStore();
  const navigate = useNavigate();
  const [qty, setQty] = useState(1);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (p) document.title = `${p.name} – Cocoon`;
    return () => {
      document.title = "Cocoon";
    };
  }, [p]);

  if (error) return <p className="p-12 text-center">{error.message}</p>;
  if (!p) return null;

  const d = p.details || {};
  const onSale = p.sale_price < p.price;
  const buyNow = () => {
    addToCart(p, qty);
    navigate("/gio-hang");
  };
  const share = async () => {
    const data = { title: p.name, url: window.location.href };
    if (navigator.share) return navigator.share(data).catch(() => {});
    await navigator.clipboard?.writeText(data.url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 md:py-12 pb-28 md:pb-12">
      <div className="grid md:grid-cols-2 gap-8 md:gap-12">
        <Gallery images={[p.image_url, ...p.images].filter(Boolean)} alt={p.name} />
        <div>
          <p className="text-sm text-ink/60">{p.category?.name}</p>
          <h1 className="font-serif text-3xl md:text-4xl mt-2">{p.name}</h1>
          <div className="mt-4 flex items-center gap-3 flex-wrap">
            <span className="text-2xl">{vnd(p.sale_price)}</span>
            {onSale && (
              <>
                <span className="line-through text-ink/40">{vnd(p.price)}</span>
                <span className="bg-clay-dark text-white text-xs px-2 py-1">-{Math.round(p.promotion.discount_percent)}%</span>
              </>
            )}
          </div>
          {p.sold_count > 0 && <p className="mt-2 text-sm text-ink/60">Đã bán {compact(p.sold_count)}</p>}
          {p.description && <p className="mt-5 text-sm leading-relaxed text-ink/80">{p.description}</p>}
          {d.tags?.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {d.tags.map((t) => (
                <span key={t} className="border border-ink/20 text-xs px-3 py-1 capitalize">{t}</span>
              ))}
            </div>
          )}
          <dl className="mt-5 space-y-2 text-sm">
            {d.suitable_for && <Row label="Thích hợp với" value={d.suitable_for} />}
            {d.key_ingredients && <Row label="Thành phần chính" value={d.key_ingredients} />}
          </dl>

          <div className="mt-8 hidden md:flex items-center gap-3">
            <Qty qty={qty} setQty={setQty} />
            <button onClick={() => addToCart(p, qty)} className="btn flex-1 whitespace-nowrap">
              Thêm vào giỏ — <span className="normal-case">{vnd(p.sale_price * qty)}</span>
            </button>
          </div>
          <div className="mt-6 md:mt-3 flex gap-3">
            <button onClick={buyNow} className="btn btn-light flex-1 border border-ink/30">Mua ngay</button>
            <button onClick={share} className="btn btn-light !px-4 border border-ink/30" aria-label="Chia sẻ" title="Chia sẻ">
              <Share2 size={18} />
            </button>
          </div>
          {copied && <p className="mt-2 text-sm text-clay-dark">Đã sao chép liên kết</p>}
        </div>
      </div>

      <Story d={d} />
      <Reviews slug={slug} />
      <Related p={p} />
      <StickyBar p={p} qty={qty} setQty={setQty} onAdd={() => addToCart(p, qty)} />
    </div>
  );
}

const Row = ({ label, value }) => (
  <div className="flex gap-3">
    <dt className="w-36 shrink-0 text-ink/60">{label}</dt>
    <dd>{value}</dd>
  </div>
);

function Qty({ qty, setQty }) {
  return (
    <div className="flex items-center border border-ink/30 h-12">
      <button aria-label="Giảm" onClick={() => setQty(Math.max(1, qty - 1))} className="w-10 h-full grid place-items-center"><Minus size={16} /></button>
      <span className="w-8 text-center">{qty}</span>
      <button aria-label="Tăng" onClick={() => setQty(Math.min(99, qty + 1))} className="w-10 h-full grid place-items-center"><Plus size={16} /></button>
    </div>
  );
}

function Gallery({ images, alt }) {
  const [i, setI] = useState(0);
  const go = (n) => setI((i + n + images.length) % images.length);
  return (
    <div>
      <div className="relative bg-sand aspect-square overflow-hidden">
        <img src={images[i]} alt={alt} className="w-full h-full object-cover" />
        {images.length > 1 && (
          <>
            <button aria-label="Ảnh trước" onClick={() => go(-1)} className="absolute left-2 top-1/2 -translate-y-1/2 bg-cream/80 w-9 h-9 grid place-items-center"><ChevronLeft size={20} /></button>
            <button aria-label="Ảnh sau" onClick={() => go(1)} className="absolute right-2 top-1/2 -translate-y-1/2 bg-cream/80 w-9 h-9 grid place-items-center"><ChevronRight size={20} /></button>
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-2">
          {images.map((src, n) => (
            <button key={src} onClick={() => setI(n)} className={`w-16 h-16 bg-sand overflow-hidden border-2 ${n === i ? "border-clay-dark" : "border-transparent"}`}>
              <img src={src} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Story({ d }) {
  const [open, setOpen] = useState(false);
  const paras = (d.story || "").split(/\n\s*\n/).filter(Boolean);
  const specs = [["Lượng dùng", d.amount], ["Kết cấu", d.texture], ["Mùi hương", d.scent], ["Lưu ý", d.note], ["Xuất xứ", d.origin]].filter(([, v]) => v);
  const has = paras.length || d.ideal_for?.length || d.benefits?.length || d.ingredients?.length || d.usage || specs.length;
  if (!has) return null;
  return (
    <section className="mt-16 max-w-3xl space-y-10">
      {paras.length > 0 && (
        <div>
          <div className={`space-y-4 leading-relaxed text-ink/80 ${open ? "" : "max-h-40 overflow-hidden"}`}>
            {paras.map((t, n) => <p key={n}>{t}</p>)}
          </div>
          {paras.join("").length > 280 && (
            <button onClick={() => setOpen(!open)} className="mt-3 text-sm underline">{open ? "Thu gọn" : "Xem thêm"}</button>
          )}
        </div>
      )}
      {d.ideal_for?.length > 0 && <List title="Lý tưởng cho" items={d.ideal_for} />}
      {d.benefits?.length > 0 && <List title="Công dụng" items={d.benefits} />}
      {d.ingredients?.length > 0 && (
        <div>
          <h2 className="font-serif text-2xl mb-4">Thành phần chính</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {d.ingredients.map((g) => (
              <div key={g.name} className="bg-sand p-4">
                <h3 className="font-medium">{g.name}</h3>
                {g.description && <p className="mt-1 text-sm text-ink/70">{g.description}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
      {(d.usage || specs.length > 0) && (
        <div>
          <h2 className="font-serif text-2xl mb-4">Cách sử dụng</h2>
          {d.usage && <p className="leading-relaxed text-ink/80">{d.usage}</p>}
          <dl className="mt-4 space-y-2 text-sm">{specs.map(([k, v]) => <Row key={k} label={k} value={v} />)}</dl>
        </div>
      )}
    </section>
  );
}

const List = ({ title, items }) => (
  <div>
    <h2 className="font-serif text-2xl mb-4">{title}</h2>
    <ul className="space-y-2 list-disc pl-5 text-ink/80">{items.map((t) => <li key={t}>{t}</li>)}</ul>
  </div>
);

function Stars({ value, size = 16 }) {
  return (
    <span className="inline-flex" aria-label={`${value} sao`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} className={n <= Math.round(value) ? "fill-clay text-clay" : "text-ink/25"} />
      ))}
    </span>
  );
}

function Reviews({ slug }) {
  const { user, isAdmin } = useStore();
  const [page, setPage] = useState(0);
  const [version, setVersion] = useState(0); // tăng để tải lại sau khi gửi / xoá
  const { data } = useFetch(`/products/${slug}/reviews?limit=${PAGE}&offset=${page * PAGE}&v=${version}`);
  const [form, setForm] = useState({ rating: 5, skin_type: "", comment: "" });
  const [msg, setMsg] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setMsg("");
    try {
      await api(`/products/${slug}/reviews`, { method: "POST", body: form });
      setPage(0);
      setVersion((v) => v + 1);
      setForm({ rating: 5, skin_type: "", comment: "" });
    } catch (err) {
      setMsg(err.message);
    }
  };
  const remove = async (id) => {
    if (!confirm("Xoá đánh giá này?")) return;
    await api(`/admin/reviews/${id}`, { method: "DELETE" });
    setVersion((v) => v + 1);
  };

  if (!data) return null;
  const pages = Math.ceil(data.count / PAGE);
  return (
    <section className="mt-16">
      <h2 className="font-serif text-2xl mb-6">Đánh giá của khách hàng</h2>
      <div className="grid md:grid-cols-[220px_1fr] gap-8">
        <div>
          {data.count > 0 ? (
            <>
              <div className="text-5xl font-serif">{data.average.toFixed(1)}</div>
              <Stars value={data.average} size={18} />
              <p className="text-sm text-ink/60 mt-1">{data.count} đánh giá</p>
              <div className="mt-4 space-y-1">
                {[5, 4, 3, 2, 1].map((n) => (
                  <div key={n} className="flex items-center gap-2 text-xs">
                    <span className="w-3">{n}</span>
                    <div className="flex-1 h-2 bg-sand"><div className="h-full bg-clay" style={{ width: `${(data.distribution[n] / data.count) * 100}%` }} /></div>
                    <span className="w-6 text-right text-ink/60">{data.distribution[n]}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-ink/60">Chưa có đánh giá nào.</p>
          )}
        </div>
        <div>
          <ul className="divide-y divide-ink/10">
            {data.items.map((r) => (
              <li key={r.id} className="py-4">
                <div className="flex items-center gap-3 flex-wrap">
                  <Stars value={r.rating} size={14} />
                  <span className="font-medium text-sm">{r.author}</span>
                  {r.skin_type && <span className="text-xs text-ink/60">{r.skin_type}</span>}
                  <span className="text-xs text-ink/40">{new Date(r.created_at).toLocaleDateString("vi-VN")}</span>
                  {isAdmin && <button onClick={() => remove(r.id)} className="ml-auto text-xs underline text-clay-dark">Xoá</button>}
                </div>
                {r.comment && <p className="mt-2 text-sm text-ink/80 whitespace-pre-line break-words">{r.comment}</p>}
              </li>
            ))}
          </ul>
          {pages > 1 && (
            <div className="mt-4 flex gap-2">
              {Array.from({ length: pages }, (_, n) => (
                <button key={n} onClick={() => setPage(n)} className={`w-8 h-8 text-sm border ${n === page ? "bg-ink text-cream border-ink" : "border-ink/30"}`}>{n + 1}</button>
              ))}
            </div>
          )}

          <div className="mt-8 border-t border-ink/10 pt-6">
            <h3 className="font-medium mb-3">Viết đánh giá</h3>
            {user ? (
              <form onSubmit={submit} className="space-y-3 max-w-lg">
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button type="button" key={n} aria-label={`${n} sao`} onClick={() => setForm({ ...form, rating: n })}>
                      <Star size={24} className={n <= form.rating ? "fill-clay text-clay" : "text-ink/25"} />
                    </button>
                  ))}
                </div>
                <select className="input" value={form.skin_type} onChange={(e) => setForm({ ...form, skin_type: e.target.value })}>
                  <option value="">Loại da (không bắt buộc)</option>
                  {SKIN_TYPES.map((s) => <option key={s}>{s}</option>)}
                </select>
                <textarea className="input" rows={4} maxLength={1000} placeholder="Chia sẻ cảm nhận của bạn" value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} />
                {msg && <p className="text-sm text-clay-dark">{msg}</p>}
                <button className="btn">Gửi đánh giá</button>
              </form>
            ) : (
              <p className="text-sm">Vui lòng <Link to="/dang-nhap" className="underline">đăng nhập</Link> để viết đánh giá.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function Related({ p }) {
  const { data } = useFetch(p.category ? `/products?category=${p.category.slug}` : "/products");
  const items = (data || []).filter((x) => x.id !== p.id).slice(0, 4);
  if (!items.length) return null;
  return (
    <section className="mt-16">
      <h2 className="font-serif text-2xl mb-6">Sản phẩm liên quan</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
        {items.map((x, i) => <ProductCard key={x.id} p={x} i={i} />)}
      </div>
    </section>
  );
}

// Thanh mua hàng cố định dưới màn hình điện thoại; dùng portal vì tổ tiên có transform làm hỏng position: fixed
function StickyBar({ p, qty, setQty, onAdd }) {
  return createPortal(
    <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-cream border-t border-ink/10 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center gap-3">
      <Qty qty={qty} setQty={setQty} />
      <button onClick={onAdd} className="btn flex-1 !px-3 whitespace-nowrap">Thêm vào giỏ — <span className="normal-case">{vnd(p.sale_price * qty)}</span></button>
    </div>,
    document.body,
  );
}
