import { m } from "motion/react";

// Hiện dần + trượt lên khi cuộn tới. `i` dùng để so le theo cột trong lưới.
export default function Reveal({ i = 0, className, children }) {
  return (
    <m.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, delay: (i % 4) * 0.08, ease: "easeOut" }}
    >
      {children}
    </m.div>
  );
}
