import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { useStore } from "../store";

function AuthForm({ mode }) {
  const { login, register } = useStore();
  const navigate = useNavigate();
  const { state } = useLocation();
  const isLogin = mode === "login";
  const [form, setForm] = useState({ email: "", password: "", full_name: "" });
  const [error, setError] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await (isLogin ? login({ email: form.email, password: form.password }) : register(form));
      navigate(state?.from || "/", { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 md:py-16 grid md:grid-cols-2 gap-10 items-center">
      <img src="/images/banners/green-living.jpg" alt="" className="hidden md:block w-full h-full max-h-[520px] object-cover bg-sand" />
      <form onSubmit={submit} className="space-y-4 w-full max-w-sm mx-auto">
        <h1 className="font-serif text-4xl">{isLogin ? "Đăng nhập" : "Đăng ký"}</h1>
        <p className="text-sm text-ink/60">{isLogin ? "Đăng nhập để đặt hàng và theo dõi đơn." : "Tạo tài khoản để đặt hàng và viết đánh giá."}</p>
        {state?.from && <p className="text-sm bg-sand p-3">Vui lòng đăng nhập để tiếp tục.</p>}
        {!isLogin && <input required className="input" placeholder="Họ tên" autoComplete="name" value={form.full_name} onChange={set("full_name")} />}
        <input required type="email" className="input" placeholder="Email" autoComplete="email" value={form.email} onChange={set("email")} />
        <div className="relative">
          <input required type={show ? "text" : "password"} minLength={6} className="input pr-11" placeholder="Mật khẩu (từ 6 ký tự)" autoComplete={isLogin ? "current-password" : "new-password"} value={form.password} onChange={set("password")} />
          <button type="button" aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"} onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink/50">
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button disabled={busy} className="btn w-full">{isLogin ? "Đăng nhập" : "Tạo tài khoản"}</button>
        <p className="text-sm text-center text-ink/70">
          {isLogin ? <>Chưa có tài khoản? <Link to="/dang-ky" state={state} className="underline">Đăng ký</Link></> : <>Đã có tài khoản? <Link to="/dang-nhap" state={state} className="underline">Đăng nhập</Link></>}
        </p>
      </form>
    </div>
  );
}

export const Login = () => <AuthForm mode="login" />;
export const Register = () => <AuthForm mode="register" />;
