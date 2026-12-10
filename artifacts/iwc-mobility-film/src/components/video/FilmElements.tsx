import type { CSSProperties } from 'react';
import { motion } from 'framer-motion';

export const EASE = [0.22, 1, 0.36, 1] as const;

export function FilmScreen({
  image,
  className = '',
  style,
}: {
  image: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <motion.div className={`film-screen ${className}`} style={style}>
      <img src={`${import.meta.env.BASE_URL}images/site-${image}.png`} alt="" />
    </motion.div>
  );
}

export function ArabicSubtitle({ children }: { children: string }) {
  return (
    <motion.p
      className="film-subtitle film-arabic"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.42, delay: 0.3, ease: EASE }}
      dir="rtl"
    >
      <span className="film-dialogue-label" dir="ltr">ARABIC SUBTITLE / MOHAMED</span>
      <span>{children}</span>
    </motion.p>
  );
}

export function SourceTag({ children }: { children: string }) {
  return <div className="film-source">{children}</div>;
}

export function Locator({ style }: { style?: CSSProperties }) {
  return <motion.div className="film-pin" style={style} layoutId="iwc-locator" />;
}
