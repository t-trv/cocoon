import { Link } from "react-router-dom";
import Reveal from "./Reveal";
import { readMinutes } from "./Markdown";

export const postMeta = (p) => `${new Date(p.created_at).toLocaleDateString("vi-VN")} · ${readMinutes(p.content)} phút đọc`;

export default function PostCard({ p, i = 0 }) {
  return (
    <Reveal i={i}>
      <Link to={`/bai-viet/${p.slug}`} className="group block">
        <div className="overflow-hidden">
          <img src={p.image_url} alt={p.title} loading="lazy" className="w-full aspect-[4/3] object-cover bg-sand group-hover:scale-105 transition duration-500" />
        </div>
        <p className="mt-3 text-xs text-ink/50">{postMeta(p)}</p>
        <h2 className="mt-1 font-serif text-xl text-ink group-hover:text-clay-dark">{p.title}</h2>
        <p className="mt-1 text-sm line-clamp-2">{p.summary}</p>
      </Link>
    </Reveal>
  );
}
