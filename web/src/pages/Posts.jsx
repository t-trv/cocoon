import { useState } from "react";
import { Link } from "react-router-dom";
import { useFetch } from "../hooks";
import PostCard, { postMeta } from "../components/PostCard";

const STEP = 6;

export default function Posts() {
  const { data: posts } = useFetch("/posts");
  const [shown, setShown] = useState(STEP);
  if (!posts) return null;
  const [first, ...rest] = posts;
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-12">
      <h1 className="font-serif text-4xl text-ink mb-8">Bài viết</h1>
      {first && (
        <Link to={`/bai-viet/${first.slug}`} className="group grid md:grid-cols-2 gap-6 md:gap-10 items-center mb-12">
          <div className="overflow-hidden">
            <img src={first.image_url} alt={first.title} className="w-full aspect-[4/3] object-cover bg-sand group-hover:scale-105 transition duration-500" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-clay-dark">Mới nhất</p>
            <h2 className="mt-2 font-serif text-3xl md:text-4xl group-hover:text-clay-dark">{first.title}</h2>
            <p className="mt-2 text-xs text-ink/50">{postMeta(first)}</p>
            <p className="mt-4 text-ink/80">{first.summary}</p>
            <span className="mt-5 inline-block underline">Đọc bài viết</span>
          </div>
        </Link>
      )}
      <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-8">
        {rest.slice(0, shown).map((p, i) => <PostCard key={p.id} p={p} i={i} />)}
      </div>
      {rest.length > shown && (
        <div className="text-center mt-10"><button className="btn btn-light" onClick={() => setShown(shown + STEP)}>Xem thêm</button></div>
      )}
    </div>
  );
}
