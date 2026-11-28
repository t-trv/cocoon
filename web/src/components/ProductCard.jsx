import { m } from "motion/react";
import { Link } from "react-router-dom";
import Reveal from "./Reveal";
import { compact, vnd } from "../api";
import { useStore } from "../store";

export default function ProductCard({ p, i = 0 }) {
  const { addToCart } = useStore();
  const onSale = p.sale_price < p.price;
  return (
    <Reveal i={i} className="group flex flex-col">
      <Link to={`/san-pham/${p.slug}`} className="block bg-sand aspect-square overflow-hidden relative">
        <img src={p.image_url} alt={p.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
        {onSale && <span className="absolute top-3 left-3 bg-clay-dark text-white text-xs px-2 py-1">-{Math.round(p.promotion.discount_percent)}%</span>}
      </Link>
      {/* Tên luôn chiếm đúng 2 dòng (dài thì cắt "…") để các thẻ trong lưới đều nhau */}
      <Link to={`/san-pham/${p.slug}`} title={p.name} className="mt-3 text-sm leading-snug h-[2.75rem] line-clamp-2 hover:text-clay-dark">{p.name}</Link>
      <div className="mt-1 text-sm whitespace-nowrap">
        <span className="font-medium">{vnd(p.sale_price)}</span>
        {onSale && <span className="ml-2 line-through text-ink/40">{vnd(p.price)}</span>}
      </div>
      <div className="mt-0.5 h-4 text-xs text-ink/60">{p.sold_count > 0 && `Đã bán ${compact(p.sold_count)}`}</div>
      <m.button whileTap={{ scale: 0.96 }} onClick={() => addToCart(p)} className="btn mt-3 w-full whitespace-nowrap !px-2 !py-2.5 !text-base md:!text-lg md:!px-8 md:!py-3">Thêm vào giỏ</m.button>
    </Reveal>
  );
}
