import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Facebook, Link2 } from "lucide-react";
import { useFetch } from "../hooks";
import Markdown, { headingsOf, parseMarkdown, readMinutes } from "../components/Markdown";
import PostCard from "../components/PostCard";
import ProductCard from "../components/ProductCard";

export default function PostDetail() {
  const { slug } = useParams();
  return <Article key={slug} slug={slug} />;
}

function Article({ slug }) {
  const { data: p, error } = useFetch(`/posts/${slug}`);
  const { data: posts } = useFetch("/posts");
  const { data: products } = useFetch("/products?category=duong-da");
  const [copied, setCopied] = useState(false);
  const blocks = useMemo(() => parseMarkdown(p?.content), [p]);

  useEffect(() => {
    if (p) document.title = `${p.title} – Cocoon`;
    return () => {
      document.title = "Cocoon";
    };
  }, [p]);

  if (error) return <p className="p-12 text-center">{error.message}</p>;
  if (!p) return null;

  const toc = headingsOf(blocks);
  const others = (posts || []).filter((x) => x.id !== p.id).slice(0, 3);
  const url = window.location.href;
  const copy = async () => {
    await navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <article>
      <div className="bg-sand">
        <img src={p.image_url} alt="" className="w-full max-h-[420px] object-cover" />
      </div>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 md:py-12 grid lg:grid-cols-[1fr_260px] gap-10">
        <div className="max-w-3xl">
          <p className="text-xs text-ink/50">
            <b className="text-ink/80">Cocoon</b> | {new Date(p.created_at).toLocaleDateString("vi-VN")} | {readMinutes(p.content)} phút đọc
          </p>
          <h1 className="font-serif text-3xl md:text-5xl mt-3 leading-tight">{p.title}</h1>
          {p.summary && <p className="mt-4 text-lg text-ink/70">{p.summary}</p>}
          <div className="mt-5 flex items-center gap-3 text-sm">
            <span className="text-ink/60">Chia sẻ</span>
            <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer" aria-label="Chia sẻ Facebook" className="p-2 border border-ink/20 hover:border-ink"><Facebook size={16} /></a>
            <button onClick={copy} aria-label="Sao chép liên kết" className="p-2 border border-ink/20 hover:border-ink"><Link2 size={16} /></button>
            {copied && <span className="text-clay-dark">Đã sao chép liên kết</span>}
          </div>

          {toc.length > 1 && (
            <nav className="lg:hidden mt-6 bg-sand p-4 text-sm">
              <p className="font-medium mb-2">Nội dung chính</p>
              <ol className="list-decimal pl-5 space-y-1">{toc.map((h) => <li key={h.id}><a href={`#${h.id}`} className="hover:text-clay-dark">{h.text}</a></li>)}</ol>
            </nav>
          )}

          <div className="mt-8"><Markdown blocks={blocks} /></div>
          <Link to="/bai-viet" className="mt-10 inline-block underline">← Tất cả bài viết</Link>
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-6 space-y-8">
            {toc.length > 1 && (
              <nav className="text-sm">
                <p className="font-medium mb-2">Nội dung chính</p>
                <ol className="space-y-2 border-l border-ink/15">{toc.map((h) => <li key={h.id}><a href={`#${h.id}`} className="block pl-3 text-ink/70 hover:text-clay-dark">{h.text}</a></li>)}</ol>
              </nav>
            )}
            {others.length > 0 && (
              <div>
                <p className="font-serif text-xl mb-3">Bài viết phổ biến</p>
                <ul className="space-y-4">
                  {others.map((o) => (
                    <li key={o.id}>
                      <Link to={`/bai-viet/${o.slug}`} className="flex gap-3 group">
                        <img src={o.image_url} alt="" className="w-16 h-16 object-cover bg-sand shrink-0" />
                        <span className="text-sm leading-snug group-hover:text-clay-dark">{o.title}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </aside>
      </div>

      {products?.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-12">
          <h2 className="font-serif text-2xl mb-6">Sản phẩm gợi ý</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {products.slice(0, 4).map((x, i) => <ProductCard key={x.id} p={x} i={i} />)}
          </div>
        </section>
      )}
      {others.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-12 lg:hidden">
          <h2 className="font-serif text-2xl mb-6">Bài viết khác</h2>
          <div className="grid sm:grid-cols-3 gap-6">{others.map((o, i) => <PostCard key={o.id} p={o} i={i} />)}</div>
        </section>
      )}
    </article>
  );
}
