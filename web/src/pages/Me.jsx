import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../store";

export default function Me() {
  const { user, isAdmin, logout } = useStore();
  const navigate = useNavigate();
  const out = () => {
    logout();
    navigate("/");
  };
  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-10 md:py-16">
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-clay text-white grid place-items-center text-2xl font-semibold">{user.full_name.trim().charAt(0).toUpperCase()}</div>
        <div>
          <h1 className="font-serif text-3xl">{user.full_name}</h1>
          <p className="text-sm text-ink/60">{user.email}</p>
        </div>
      </div>
      <ul className="mt-8 divide-y divide-ink/10 bg-white text-sm">
        <li><Link to="/don-hang" className="block p-4 hover:bg-sand">Đơn hàng của tôi</Link></li>
        {isAdmin && <li><Link to="/admin" className="block p-4 hover:bg-sand">Quản trị</Link></li>}
        <li><button onClick={out} className="w-full text-left p-4 hover:bg-sand text-red-700">Đăng xuất</button></li>
      </ul>
    </div>
  );
}
