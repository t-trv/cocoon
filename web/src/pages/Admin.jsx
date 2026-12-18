import { useCallback, useEffect, useState } from "react";
import { api, vnd } from "../api";
import { STATUS, PAYMENT } from "./Orders";
import Markdown, { parseMarkdown } from "../components/Markdown";

const TABS = { orders: "Đơn hàng", products: "Sản phẩm", promos: "Khuyến mãi", posts: "Bài viết", subscribers: "Nhận tin", report: "Báo cáo" };

// Chọn file -> upload lên MinIO qua API -> lưu URL trả về
function ImageField({ folder, value, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const pick = async (e) => {
    const file = e.target.files[0];
    e.target.value = ""; // cho phép chọn lại cùng một file
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.append("file", file);
      const { url } = await api(`/admin/upload?folder=${folder}`, { method: "POST", body });
      onChange(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-4">
      {value ? <img src={value} alt="" className="w-20 h-20 object-cover bg-sand" /> : <div className="w-20 h-20 bg-sand" />}
      <div className="text-sm">
        <label className="btn btn-light !py-2 !px-4 !text-base cursor-pointer border border-ink/20">
          {busy ? "Đang tải lên..." : value ? "Đổi ảnh" : "Chọn ảnh"}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" disabled={busy} onChange={pick} />
        </label>
        <p className="mt-1 text-ink/50">JPG, PNG hoặc WebP, tối đa 5MB</p>
        {error && <p className="text-red-700">{error}</p>}
      </div>
    </div>
  );
}

function useList(path) {
  const [data, setData] = useState([]);
  const reload = useCallback(() => api(path).then(setData), [path]);
  useEffect(() => {
    reload();
  }, [reload]);
  return [data, reload];
}

function Orders() {
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [all, reload] = useList(`/admin/orders${status ? `?status=${status}` : ""}`);
  const k = q.trim().toLowerCase();
  const orders = k ? all.filter((o) => `${o.id} ${o.full_name} ${o.phone}`.toLowerCase().includes(k)) : all;
  const act = (id, action) => api(`/admin/orders/${id}/${action}`, { method: "POST" }).then(reload).catch((e) => alert(e.message));
  const exportXlsx = async () => {
    const blob = await api("/admin/orders-export", { raw: true });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "orders.xlsx";
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <>
      <div className="flex flex-wrap gap-3 mb-4">
        <button onClick={exportXlsx} className="btn">Xuất Excel</button>
        <input className="input w-full sm:!w-56" placeholder="Tìm mã đơn, tên, SĐT" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input w-full sm:!w-44" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tất cả trạng thái</option>
          {Object.entries(STATUS).map(([k2, label]) => <option key={k2} value={k2}>{label}</option>)}
        </select>
      </div>
      <div className="space-y-3">
        {orders.map((o) => (
          <div key={o.id} className="bg-white p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <b>Đơn #{o.id}</b>
              <span className="text-ink/60">{new Date(o.created_at).toLocaleDateString("vi-VN")} · {STATUS[o.status]}</span>
            </div>
            <div className="mt-2">{o.full_name} · <a href={`tel:${o.phone}`} className="underline">{o.phone}</a></div>
            <div className="text-ink/60">{o.address}</div>
            <ul className="mt-2 text-ink/80">{o.items.map((i, k) => <li key={k}>{i.name} ×{i.quantity}</li>)}</ul>
            <div className="mt-3 flex items-center justify-between gap-3">
              <span><b>{vnd(o.total)}</b> <span className="text-ink/60">· {PAYMENT[o.payment_method]}</span></span>
              {o.status === "pending" && (
                <div className="space-x-4">
                  <button className="underline" onClick={() => act(o.id, "approve")}>Duyệt</button>
                  <button className="underline text-red-700" onClick={() => act(o.id, "cancel")}>Huỷ</button>
                </div>
              )}
            </div>
          </div>
        ))}
        {!orders.length && <p className="text-ink/60">Không có đơn hàng.</p>}
      </div>
    </>
  );
}

// Form lưu danh sách dưới dạng text (mỗi dòng một mục) → chuyển qua lại với JSON của API
const lines = (t) => t.split("\n").map((x) => x.trim()).filter(Boolean);
const EMPTY_DETAILS = { tags: "", suitable_for: "", key_ingredients: "", story: "", ideal_for: "", benefits: "", ingredients: "", usage: "", amount: "", texture: "", scent: "", note: "", origin: "" };
const EMPTY_PRODUCT = { name: "", slug: "", description: "", price: 0, image_url: "", images: [], dt: EMPTY_DETAILS, category_id: null, promotion_id: null, is_active: true };

const toForm = (p) => {
  const d = { ...EMPTY_DETAILS, ...p.details };
  return {
    ...p, category_id: p.category?.id ?? null, promotion_id: p.promotion?.id ?? null,
    dt: { ...d, tags: d.tags.join(", "), ideal_for: d.ideal_for.join("\n"), benefits: d.benefits.join("\n"),
      ingredients: d.ingredients.map((g) => `${g.name}: ${g.description}`).join("\n") },
  };
};
const toBody = ({ dt, ...f }) => ({
  ...f,
  images: f.images.filter(Boolean),
  details: {
    ...dt,
    tags: dt.tags.split(",").map((x) => x.trim()).filter(Boolean),
    ideal_for: lines(dt.ideal_for),
    benefits: lines(dt.benefits),
    ingredients: lines(dt.ingredients).map((l) => {
      const [name, ...rest] = l.split(":");
      return { name: name.trim(), description: rest.join(":").trim() };
    }),
  },
});

function Products() {
  const [allProducts, reload] = useList("/admin/products");
  const [search, setSearch] = useState("");
  const products = allProducts.filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase()));
  const [categories] = useList("/categories");
  const [promos] = useList("/admin/promotions");
  const [form, setForm] = useState(null);
  const set = (k, num) => (e) => setForm({ ...form, [k]: num ? (e.target.value ? Number(e.target.value) : null) : e.target.value });
  const setDt = (k) => (e) => setForm({ ...form, dt: { ...form.dt, [k]: e.target.value } });
  const setImage = (n, url) => setForm({ ...form, images: form.images.map((x, i) => (i === n ? url : x)) });

  const save = async (e) => {
    e.preventDefault();
    try {
      await api(form.id ? `/admin/products/${form.id}` : "/admin/products", { method: form.id ? "PUT" : "POST", body: toBody(form) });
      setForm(null);
      reload();
    } catch (err) {
      alert(err.message);
    }
  };

  if (form)
    return (
      <form onSubmit={save} className="max-w-xl space-y-3">
        <input required className="input" placeholder="Tên" value={form.name} onChange={set("name")} />
        <input required className="input" placeholder="Slug (vd: gel-tam-nghe)" value={form.slug} onChange={set("slug")} />
        <input required type="number" min="0" className="input" placeholder="Giá (VND)" value={form.price} onChange={set("price", true)} />
        <ImageField folder="products" value={form.image_url} onChange={(url) => setForm({ ...form, image_url: url })} />
        <textarea className="input" placeholder="Mô tả" value={form.description} onChange={set("description")} />
        <select className="input" value={form.category_id ?? ""} onChange={set("category_id", true)}>
          <option value="">— Danh mục —</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="input" value={form.promotion_id ?? ""} onChange={set("promotion_id", true)}>
          <option value="">— Không khuyến mãi —</option>
          {promos.map((p) => <option key={p.id} value={p.id}>{p.name} (-{Math.round(p.discount_percent)}%)</option>)}
        </select>
        <p className="text-sm font-medium pt-2">Ảnh phụ (tối đa 8)</p>
        {form.images.map((url, n) => (
          <div key={n} className="flex items-center gap-3">
            <ImageField folder="products" value={url} onChange={(u) => setImage(n, u)} />
            <button type="button" className="underline text-sm" onClick={() => setForm({ ...form, images: form.images.filter((_, i) => i !== n) })}>Xoá</button>
          </div>
        ))}
        {form.images.length < 8 && <button type="button" className="underline text-sm" onClick={() => setForm({ ...form, images: [...form.images, ""] })}>+ Thêm ảnh phụ</button>}
        <p className="text-sm font-medium pt-2">Nội dung trang chi tiết</p>
        <input className="input" placeholder="Nhãn, ngăn cách bằng dấu phẩy (vd: thuần chay, không chứa cồn)" value={form.dt.tags} onChange={setDt("tags")} />
        <input className="input" placeholder="Thích hợp với" value={form.dt.suitable_for} onChange={setDt("suitable_for")} />
        <input className="input" placeholder="Thành phần chính (rút gọn)" value={form.dt.key_ingredients} onChange={setDt("key_ingredients")} />
        <textarea className="input" rows={5} placeholder="Giới thiệu (ngắt đoạn bằng dòng trống)" value={form.dt.story} onChange={setDt("story")} />
        <textarea className="input" rows={3} placeholder="Lý tưởng cho (mỗi dòng một ý)" value={form.dt.ideal_for} onChange={setDt("ideal_for")} />
        <textarea className="input" rows={3} placeholder="Công dụng (mỗi dòng một ý)" value={form.dt.benefits} onChange={setDt("benefits")} />
        <textarea className="input" rows={3} placeholder="Thành phần (mỗi dòng: Tên: mô tả)" value={form.dt.ingredients} onChange={setDt("ingredients")} />
        <textarea className="input" rows={3} placeholder="Cách sử dụng" value={form.dt.usage} onChange={setDt("usage")} />
        <input className="input" placeholder="Lượng dùng" value={form.dt.amount} onChange={setDt("amount")} />
        <input className="input" placeholder="Kết cấu" value={form.dt.texture} onChange={setDt("texture")} />
        <input className="input" placeholder="Mùi hương" value={form.dt.scent} onChange={setDt("scent")} />
        <input className="input" placeholder="Lưu ý" value={form.dt.note} onChange={setDt("note")} />
        <input className="input" placeholder="Xuất xứ" value={form.dt.origin} onChange={setDt("origin")} />
        <label className="text-sm flex gap-2"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> Đang bán</label>
        <div className="flex gap-3"><button className="btn">Lưu</button><button type="button" className="btn btn-light" onClick={() => setForm(null)}>Huỷ</button></div>
      </form>
    );

  return (
    <>
      <div className="flex flex-wrap gap-3 mb-4">
        <button className="btn" onClick={() => setForm(EMPTY_PRODUCT)}>Thêm sản phẩm</button>
        <input className="input w-full sm:!w-56" placeholder="Tìm sản phẩm" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <table className="w-full text-sm bg-white">
        <tbody>
          {products.map((p) => (
            <tr key={p.id} className="border-t border-ink/10">
              <td className="p-2 w-14"><img src={p.image_url} alt="" className="w-12 h-12 object-cover" /></td>
              <td className="p-2">{p.name}{!p.is_active && <span className="ml-2 text-ink/40">(ẩn)</span>}</td>
              <td className="p-2">{vnd(p.price)}</td>
              <td className="p-2"><button className="underline" onClick={() => setForm(toForm(p))}>Sửa</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

// <input type="datetime-local"> dùng giờ địa phương, API dùng ISO có múi giờ
const toLocalInput = (iso) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const EMPTY_PROMO = { name: "", discount_percent: 10, start_at: toLocalInput(new Date()), end_at: toLocalInput(new Date(Date.now() + 7 * 864e5)) };

function Promos() {
  const [promos, reload] = useList("/admin/promotions");
  const [form, setForm] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault();
    try {
      const body = { name: form.name, discount_percent: Number(form.discount_percent), start_at: new Date(form.start_at).toISOString(), end_at: new Date(form.end_at).toISOString() };
      await api(form.id ? `/admin/promotions/${form.id}` : "/admin/promotions", { method: form.id ? "PUT" : "POST", body });
      setForm(null);
      reload();
    } catch (err) {
      alert(err.message);
    }
  };
  const remove = (p) => confirm(`Xoá "${p.name}"? Các sản phẩm đang dùng sẽ về giá gốc.`) && api(`/admin/promotions/${p.id}`, { method: "DELETE" }).then(reload);

  if (form)
    return (
      <form onSubmit={save} className="max-w-xl space-y-3">
        <input required className="input" placeholder="Tên chương trình" value={form.name} onChange={set("name")} />
        <label className="block text-sm">Giảm (%) <input required type="number" min="1" max="90" step="0.1" className="input mt-1" value={form.discount_percent} onChange={set("discount_percent")} /></label>
        <label className="block text-sm">Bắt đầu <input required type="datetime-local" className="input mt-1" value={form.start_at} onChange={set("start_at")} /></label>
        <label className="block text-sm">Kết thúc <input required type="datetime-local" className="input mt-1" value={form.end_at} onChange={set("end_at")} /></label>
        <div className="flex gap-3"><button className="btn">Lưu</button><button type="button" className="btn btn-light" onClick={() => setForm(null)}>Huỷ</button></div>
      </form>
    );

  const now = Date.now();
  const state = (p) => (now < new Date(p.start_at) ? "Sắp diễn ra" : now > new Date(p.end_at) ? "Đã kết thúc" : "Đang chạy");
  return (
    <>
      <button className="btn mb-4" onClick={() => setForm(EMPTY_PROMO)}>Thêm khuyến mãi</button>
      <div className="space-y-3">
        {promos.map((p) => (
          <div key={p.id} className="bg-white p-4 text-sm">
            <div className="flex justify-between gap-3"><b>{p.name}</b><span className="shrink-0">-{p.discount_percent}%</span></div>
            <div className="mt-1 text-ink/60">{new Date(p.start_at).toLocaleDateString("vi-VN")} – {new Date(p.end_at).toLocaleDateString("vi-VN")} · {state(p)}</div>
            <div className="mt-2 space-x-4">
              <button className="underline" onClick={() => setForm({ ...p, start_at: toLocalInput(p.start_at), end_at: toLocalInput(p.end_at) })}>Sửa</button>
              <button className="underline text-red-700" onClick={() => remove(p)}>Xoá</button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function Subscribers() {
  const [rows] = useList("/admin/subscribers");
  return (
    <>
      <p className="text-sm text-ink/60 mb-3">{rows.length} email đăng ký nhận tin</p>
      <table className="w-full max-w-xl text-sm bg-white">
        <thead className="text-left bg-sand"><tr><th className="p-2">Email</th><th className="p-2">Ngày đăng ký</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.id} className="border-t border-ink/10"><td className="p-2">{r.email}</td><td className="p-2">{new Date(r.created_at).toLocaleDateString("vi-VN")}</td></tr>)}</tbody>
      </table>
    </>
  );
}

const EMPTY_POST = { title: "", slug: "", summary: "", content: "", image_url: "" };

function Posts() {
  const [posts, reload] = useList("/posts");
  const [form, setForm] = useState(null);
  const [search, setSearch] = useState("");
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault();
    try {
      await api(form.id ? `/admin/posts/${form.id}` : "/admin/posts", { method: form.id ? "PUT" : "POST", body: form });
      setForm(null);
      reload();
    } catch (err) {
      alert(err.message);
    }
  };
  const remove = (id) => confirm("Xoá bài viết này?") && api(`/admin/posts/${id}`, { method: "DELETE" }).then(reload);

  // Upload ảnh rồi chèn cú pháp Markdown vào cuối nội dung
  const insertImage = async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const { url } = await api("/admin/upload?folder=posts", { method: "POST", body });
      setForm((f) => ({ ...f, content: `${f.content}${f.content && !f.content.endsWith("\n") ? "\n\n" : ""}![Mô tả ảnh](${url})\n\n` }));
    } catch (err) {
      alert(err.message);
    } finally {
      setUploading(false);
    }
  };
  const insert = (text) => setForm((f) => ({ ...f, content: `${f.content}${f.content && !f.content.endsWith("\n") ? "\n\n" : ""}${text}` }));

  if (form)
    return (
      <form onSubmit={save} className="max-w-3xl space-y-3">
        <input required className="input" placeholder="Tiêu đề" value={form.title} onChange={set("title")} />
        <input required className="input" placeholder="Slug (vd: diem-xanh-online)" value={form.slug} onChange={set("slug")} />
        <p className="text-sm font-medium">Ảnh bìa</p>
        <ImageField folder="posts" value={form.image_url} onChange={(url) => setForm({ ...form, image_url: url })} />
        <textarea className="input" rows={2} placeholder="Tóm tắt" value={form.summary} onChange={set("summary")} />
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-medium mr-2">Nội dung (Markdown)</span>
          <button type="button" className="btn btn-light !px-3 !py-1 !text-sm !normal-case border border-ink/20" onClick={() => insert("## Tiêu đề mục")}>H2</button>
          <button type="button" className="btn btn-light !px-3 !py-1 !text-sm !normal-case border border-ink/20" onClick={() => insert("### Tiêu đề nhỏ")}>H3</button>
          <button type="button" className="btn btn-light !px-3 !py-1 !text-sm !normal-case border border-ink/20" onClick={() => insert("- Ý thứ nhất\n- Ý thứ hai")}>Danh sách</button>
          <button type="button" className="btn btn-light !px-3 !py-1 !text-sm !normal-case border border-ink/20" onClick={() => insert("> Trích dẫn")}>Trích dẫn</button>
          <label className="btn btn-light !px-3 !py-1 !text-sm !normal-case border border-ink/20 cursor-pointer">
            {uploading ? "Đang tải..." : "Chèn ảnh"}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" disabled={uploading} onChange={insertImage} />
          </label>
          <button type="button" className="underline ml-auto" onClick={() => setPreview(!preview)}>{preview ? "Soạn thảo" : "Xem trước"}</button>
        </div>
        {preview ? (
          <div className="bg-white p-5 min-h-[200px]"><Markdown blocks={parseMarkdown(form.content)} /></div>
        ) : (
          <>
            <textarea rows={16} className="input font-mono text-sm" placeholder="## Tiêu đề mục&#10;Đoạn văn... **in đậm**, [liên kết](/san-pham)" value={form.content} onChange={set("content")} />
            <p className="text-xs text-ink/50">Dòng trống để ngắt đoạn. Hỗ trợ: ## tiêu đề, - danh sách, 1. danh sách số, &gt; trích dẫn, **đậm**, [chữ](liên kết), ![mô tả](ảnh). HTML sẽ không được chạy.</p>
          </>
        )}
        <div className="flex gap-3"><button className="btn">Lưu</button><button type="button" className="btn btn-light" onClick={() => setForm(null)}>Huỷ</button></div>
      </form>
    );

  const shown = posts.filter((p) => p.title.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <>
      <div className="flex flex-wrap gap-3 mb-4">
        <button className="btn" onClick={() => setForm(EMPTY_POST)}>Thêm bài viết</button>
        <input className="input w-full sm:!w-56" placeholder="Tìm bài viết" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <table className="w-full text-sm bg-white">
        <tbody>
          {shown.map((p) => (
            <tr key={p.id} className="border-t border-ink/10">
              <td className="p-2 w-14"><img src={p.image_url} alt="" className="w-12 h-12 object-cover" /></td>
              <td className="p-2">{p.title}<div className="text-ink/50">{new Date(p.created_at).toLocaleDateString("vi-VN")}</div></td>
              <td className="p-2 space-x-3 text-right">
                <button className="underline" onClick={() => setForm(p)}>Sửa</button>
                <button className="underline text-red-700" onClick={() => remove(p.id)}>Xoá</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function Report() {
  const [r, setR] = useState(null);
  useEffect(() => {
    api("/admin/report").then(setR);
  }, []);
  if (!r) return null;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Stat label="Doanh thu (đơn đã duyệt)" value={vnd(r.revenue)} />
        {Object.entries(STATUS).map(([k, label]) => <Stat key={k} label={label} value={r.orders_by_status[k] ?? 0} />)}
      </div>
      <table className="w-full text-sm bg-white max-w-xl">
        <thead className="bg-sand text-left"><tr><th className="p-2">Ngày</th><th className="p-2">Số đơn</th><th className="p-2">Doanh thu</th></tr></thead>
        <tbody>{r.daily.map((d) => <tr key={d.date} className="border-t border-ink/10"><td className="p-2">{d.date}</td><td className="p-2">{d.orders}</td><td className="p-2">{vnd(d.revenue)}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

const Stat = ({ label, value }) => (
  <div className="bg-white p-4"><div className="text-xs text-ink/60">{label}</div><div className="text-2xl mt-1">{value}</div></div>
);

const VIEWS = { orders: Orders, products: Products, promos: Promos, posts: Posts, subscribers: Subscribers, report: Report };

export default function Admin() {
  const [tab, setTab] = useState("orders");
  const View = VIEWS[tab];
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 md:py-12">
      <h1 className="font-serif text-3xl md:text-4xl mb-4 md:mb-6">Quản trị</h1>
      <div className="flex gap-2 mb-6 overflow-x-auto [scrollbar-width:none] -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
        {Object.entries(TABS).map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} className={`px-4 py-2 text-sm border whitespace-nowrap shrink-0 ${tab === k ? "bg-ink text-white border-ink" : "border-ink/20"}`}>{label}</button>
        ))}
      </div>
      <div className="overflow-x-auto"><View /></div>
    </div>
  );
}
