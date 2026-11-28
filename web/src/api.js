const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

export const getToken = () => localStorage.getItem("token");

export async function api(path, { method = "GET", body, raw } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const isForm = body instanceof FormData; // để trình duyệt tự đặt Content-Type + boundary
  if (body && !isForm) headers["Content-Type"] = "application/json";
  const res = await fetch(BASE + path, { method, headers, body: body && (isForm ? body : JSON.stringify(body)) });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const detail = Array.isArray(err.detail) ? err.detail[0]?.msg : err.detail;
    throw new Error(detail || "Có lỗi xảy ra");
  }
  if (raw) return res.blob();
  return res.status === 204 ? null : res.json();
}

export const vnd = (n) => n.toLocaleString("vi-VN") + "đ";

// 1234 -> "1,2k", 980 -> "980"
export const compact = (n) => (n >= 1000 ? (n / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 1 }) + "k" : String(n));
