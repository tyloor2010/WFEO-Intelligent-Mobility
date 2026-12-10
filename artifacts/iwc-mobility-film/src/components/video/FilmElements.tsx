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

export function GuideCharacter({ className = '' }: { className?: string }) {
  return (
    <motion.div
      className={`film-guide ${className}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: [0, -2, 0] }}
      transition={{
        opacity: { duration: 0.28 },
        y: { duration: 1.7, repeat: Infinity, ease: 'easeInOut' },
      }}
      aria-hidden="true"
    >
      <img src={`${import.meta.env.BASE_URL}images/iwc-guide-character.png`} alt="" draggable="false" />
    </motion.div>
  );
}

export function FilmSubtitle({ children }: { children: string }) {
  return (
    <motion.p
      className="film-subtitle film-english"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.42, delay: 0.3, ease: EASE }}
      dir="ltr"
    >
      <span className="film-dialogue-label" dir="ltr">ENGLISH SUBTITLE / SALMA</span>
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
