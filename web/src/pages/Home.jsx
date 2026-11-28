import { useEffect, useState } from "react";
import { m } from "motion/react";
import { Link } from "react-router-dom";
import { useFetch } from "../hooks";
import ProductCard from "../components/ProductCard";
import PostCard from "../components/PostCard";
import Reveal from "../components/Reveal";

// 7 slide hero (như bản gốc: 7 chấm)
const HERO_SLUGS = [
  "gel-tam-nghe-hung-yen-500ml",
  "nuoc-duong-toc-tinh-dau-buoi-140ml",
  "tinh-chat-nghe-hung-yen-30ml",
  "dau-goi-bo-ket-500ml",
  "mat-na-nghe-hung-yen-100ml",
  "nuoc-tay-trang-bi-dao-500ml",
  "sua-chong-nang-sen-hau-giang-50ml",
];
const SLIDE_MS = 6000;

const rise = { hidden: { opacity: 0, y: 28 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } } };

function Hero({ slides }) {
  const [idx, setIdx] = useState(0);
  const hero = slides[idx % slides.length];

  useEffect(() => {
    if (slides.length < 2) return;
    const t = setTimeout(() => setIdx((i) => (i + 1) % slides.length), SLIDE_MS);
    return () => clearTimeout(t); // reset mỗi khi đổi slide, kể cả khi bấm chấm
  }, [idx, slides.length]);

  return (
    <section className="grid md:grid-cols-2 md:min-h-[560px]">
      <div className="bg-sand overflow-hidden h-[340px] sm:h-[440px] md:h-auto">
        <m.img key={hero.slug} src={hero.image_url} alt={hero.name} className="w-full h-full object-cover"
          initial={{ scale: 1.1, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.9, ease: "easeOut" }} />
      </div>
      <m.div key={hero.slug} className="bg-clay text-white flex flex-col justify-center px-6 sm:px-10 md:px-20 py-10 md:py-16"
        initial="hidden" animate="show" transition={{ staggerChildren: 0.12, delayChildren: 0.15 }}>
        <m.p variants={rise} className="font-display uppercase text-2xl">Sản phẩm mới</m.p>
        <m.h2 variants={rise} className="font-serif text-4xl md:text-6xl mt-3 md:mt-4 leading-tight">{hero.name}</m.h2>
        <m.p variants={rise} className="mt-6 text-base leading-relaxed max-w-lg">{hero.description}</m.p>
        <m.div variants={rise} className="w-full sm:w-fit">
          <Link to={`/san-pham/${hero.slug}`} className="btn btn-light mt-6 md:mt-8 w-full sm:min-w-[240px] justify-between group">
            Xem ngay <span className="transition-transform group-hover:translate-x-1">→</span>
          </Link>
        </m.div>
        <div className="flex gap-3 mt-10">
          {slides.map((s, i) => (
            <button key={s.slug} aria-label={`Slide ${i + 1}`} onClick={() => setIdx(i)}
              className={`h-2 w-2 rounded-full transition ${i === idx % slides.length ? "bg-white" : "bg-white/40 hover:bg-white/70"}`} />
          ))}
        </div>
      </m.div>
    </section>
  );
}

const MARQUEE = "MỸ PHẨM 100% THUẦN CHAY CHO NÉT ĐẸP TỰ NHIÊN";

function Marquee() {
  const items = Array.from({ length: 8 }, (_, i) => <span key={i} className="px-8">{MARQUEE}</span>);
  return (
    <div className="overflow-hidden border-y border-ink/10 py-5 bg-cream" aria-hidden="true">
      <div className="marquee-track flex w-max whitespace-nowrap font-marquee text-3xl md:text-5xl text-ink">
        {items}
        {items}
      </div>
    </div>
  );
}

export default function Home() {
  const { data: products } = useFetch("/products");
  const { data: posts } = useFetch("/posts");
  const slides = products ? HERO_SLUGS.map((s) => products.find((p) => p.slug === s)).filter(Boolean) : [];

  return (
    <>
      {slides.length > 0 ? <Hero slides={slides} /> : <section className="min-h-[560px] bg-sand" />}
      <Marquee />
      <section className="max-w-7xl mx-auto px-6 py-16">
        <h2 className="font-serif text-4xl text-ink mb-8">Sản phẩm nổi bật</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {products?.slice(0, 8).map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}
        </div>
        <div className="mt-10 text-center"><Link to="/san-pham" className="btn">Xem tất cả sản phẩm</Link></div>
      </section>
      <section className="max-w-7xl mx-auto px-6 pb-16 grid md:grid-cols-2 gap-6">
        {[
          ["/images/banners/black-friday.jpg", "/khuyen-mai", "Đại tiệc Black Friday, combo 2 giảm 45%"],
          ["/images/banners/green-living.jpg", "/bai-viet", "Cùng Cocoon sống xanh mỗi ngày"],
        ].map(([src, to, alt], i) => (
          <Reveal key={to} i={i}>
            <Link to={to} className="block overflow-hidden bg-sand">
              <img src={src} alt={alt} loading="lazy" className="w-full aspect-[16/9] object-cover hover:scale-105 transition duration-700" />
            </Link>
          </Reveal>
        ))}
      </section>
      <section className="max-w-7xl mx-auto px-6 pb-20">
        <h2 className="font-serif text-4xl text-ink mb-8">Bài viết mới nhất</h2>
        <div className="grid md:grid-cols-3 gap-8">
          {posts?.slice(0, 3).map((p, i) => <PostCard key={p.id} p={p} i={i} />)}
        </div>
      </section>
    </>
  );
}
