import { Link } from "react-router-dom";

// Bộ render Markdown nhỏ, an toàn: chỉ tạo phần tử React (không dùng innerHTML) nên HTML thô trong nội dung chỉ hiện như chữ.
// Hỗ trợ: ## / ### tiêu đề, đoạn văn, - danh sách, 1. danh sách số, > trích dẫn, ![alt](url) ảnh, **đậm**, [chữ](link).

const safeUrl = (u) => (/^(https?:\/\/|\/)/.test(u) ? u : null);

export const readMinutes = (text) => Math.max(1, Math.ceil((text || "").split(/\s+/).filter(Boolean).length / 180));

export function parseMarkdown(src) {
  const blocks = [];
  let para = [];
  let list = null;
  const flushPara = () => {
    if (para.length) blocks.push({ type: "p", text: para.join(" ") });
    para = [];
  };
  const flushList = () => {
    if (list) blocks.push(list);
    list = null;
  };
  for (const raw of (src || "").replace(/\r/g, "").split("\n")) {
    const line = raw.trim();
    let m;
    if (!line) {
      flushPara();
      flushList();
    } else if ((m = line.match(/^(#{2,3})\s+(.*)$/))) {
      flushPara();
      flushList();
      blocks.push({ type: `h${m[1].length}`, text: m[2] });
    } else if ((m = line.match(/^!\[(.*?)\]\((.*?)\)$/))) {
      flushPara();
      flushList();
      blocks.push({ type: "img", alt: m[1], src: m[2] });
    } else if ((m = line.match(/^>\s?(.*)$/))) {
      flushPara();
      flushList();
      blocks.push({ type: "quote", text: m[1] });
    } else if ((m = line.match(/^(?:([-*])|(\d+)\.)\s+(.*)$/))) {
      flushPara();
      const ordered = !m[1];
      if (!list || list.ordered !== ordered) {
        flushList();
        list = { type: "list", ordered, items: [] };
      }
      list.items.push(m[3]);
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara();
  flushList();
  let h = 0;
  return blocks.map((b) => (b.type === "h2" || b.type === "h3" ? { ...b, id: `muc-${h++}` } : b));
}

export const headingsOf = (blocks) => blocks.filter((b) => b.type === "h2");

function Inline({ text }) {
  // tách **đậm** và [chữ](link)
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g);
  return parts.map((s, i) => {
    let m;
    if ((m = s.match(/^\*\*([^*]+)\*\*$/))) return <strong key={i}>{m[1]}</strong>;
    if ((m = s.match(/^\[([^\]]+)\]\(([^)]+)\)$/))) {
      const url = safeUrl(m[2]);
      if (!url) return m[1];
      return url.startsWith("/") ? (
        <Link key={i} to={url} className="text-clay-dark underline">{m[1]}</Link>
      ) : (
        <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="text-clay-dark underline">{m[1]}</a>
      );
    }
    return s;
  });
}

export default function Markdown({ blocks }) {
  return (
    <div className="space-y-5 leading-[1.8] text-ink/85">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "h2":
            return <h2 key={i} id={b.id} className="font-serif text-2xl md:text-3xl text-ink pt-4 scroll-mt-24"><Inline text={b.text} /></h2>;
          case "h3":
            return <h3 key={i} id={b.id} className="font-serif text-xl text-ink pt-2 scroll-mt-24"><Inline text={b.text} /></h3>;
          case "img": {
            const url = safeUrl(b.src);
            return url ? (
              <figure key={i}>
                <img src={url} alt={b.alt} loading="lazy" className="w-full bg-sand" />
                {b.alt && <figcaption className="mt-2 text-center text-sm text-ink/50">{b.alt}</figcaption>}
              </figure>
            ) : null;
          }
          case "quote":
            return <blockquote key={i} className="border-l-4 border-clay pl-5 py-1 font-serif text-xl italic text-ink"><Inline text={b.text} /></blockquote>;
          case "list": {
            const L = b.ordered ? "ol" : "ul";
            return (
              <L key={i} className={`pl-6 space-y-1 ${b.ordered ? "list-decimal" : "list-disc"}`}>
                {b.items.map((t, k) => <li key={k}><Inline text={t} /></li>)}
              </L>
            );
          }
          default:
            return <p key={i}><Inline text={b.text} /></p>;
        }
      })}
    </div>
  );
}
