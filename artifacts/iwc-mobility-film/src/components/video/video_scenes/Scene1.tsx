import { motion } from 'framer-motion';
import { EASE, FilmSubtitle, Locator } from '../FilmElements';

export function Scene1() {
  return (
    <motion.section
      className="film-scene"
      style={{ background: '#071b1c' }}
      initial={{ opacity: 0, clipPath: 'inset(0 100% 0 0)' }}
      animate={{ opacity: 1, clipPath: 'inset(0 0% 0 0)' }}
      exit={{ opacity: 0, scale: 1.08, filter: 'blur(8px)' }}
      transition={{ duration: 0.34, ease: EASE }}
    >
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1920 1080" aria-hidden="true">
        <g fill="none" stroke="#8cff4f" strokeOpacity=".13" strokeWidth="5" strokeDasharray="1 0">
          <path d="M-80 730 H220 V660 H420 V780 H650 V710 H880 V520 H1110 V620 H1370 V780 H1600 V620 H1990" />
          <path d="M-80 790 H220 V720 H420 V840 H650 V770 H880 V580 H1110 V680 H1370 V840 H1600 V680 H1990" />
          <path d="M-30 330 H250 V390 H420 V280 H590 V360 H850 V600 H1110 V490 H1370 V350 H1620 V390 H1980" />
        </g>
        <motion.path
          d="M1230 620 H1350 V500 H1530 V550 H1680 V610 H1750 V455 H1810"
          fill="none"
          stroke="#8cff4f"
          strokeWidth="9"
          strokeDasharray="740"
          initial={{ strokeDashoffset: 740 }}
          animate={{ strokeDashoffset: 0 }}
          transition={{ duration: 1.1, delay: 1.05, ease: 'easeInOut' }}
        />
      </svg>
      <motion.div
        className="absolute left-[7%] top-[24%] z-10"
        initial={{ opacity: 0, x: -34, scale: 1.08 }}
        animate={{ opacity: 1, x: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.28, 1.8, 0.42, 1] }}
      >
        <div className="film-kicker mb-[2.6vmin]">IWC presents</div>
        <h1 className="film-headline text-[13vmin] leading-[.84]">SALMA</h1>
        <motion.div
          className="film-arabic mt-[1.4vmin] text-[3.3vmin] text-[#bcbdb2]"
          initial={{ clipPath: 'inset(0 100% 0 0)' }}
          animate={{ clipPath: 'inset(0 0 0 0)' }}
          transition={{ duration: 0.45, delay: 0.42, ease: EASE }}
          dir="rtl"
        >
          سلمي
        </motion.div>
      </motion.div>
      <motion.div
        className="absolute left-[8%] top-[63%] z-10 text-[#8cff4f]"
        initial={{ opacity: 0, scale: 1.5, rotate: -6 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 280, damping: 18, delay: 0.82 }}
      >
         <span className="font-display text-[9.5vmin] font-semibold leading-none tracking-[-.02em]">IWC</span>
        <span className="ml-[2vmin] align-middle font-mono text-[1.8vmin] tracking-[.18em] text-[#d2d0c7]">INTELLIGENT MOBILITY</span>
      </motion.div>
      <motion.div
        className="absolute right-[12%] top-[46%]"
        initial={{ scale: 0.25, opacity: 0 }}
        animate={{ scale: [0.25, 1, 1, 2.8], opacity: [0, 1, 1, 0] }}
        transition={{ duration: 3.2, times: [0, 0.12, 0.86, 1], ease: EASE }}
      >
        <Locator />
      </motion.div>
      <motion.div
        className="absolute bottom-[15%] right-[11%] font-display text-[3.1vmin] tracking-[-.04em] text-[#eeeae0]"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 2.05, ease: EASE }}
      >
        ONE CITY. CONNECTED.
      </motion.div>
      <FilmSubtitle>I’m Salma from the IWC team. We’re presenting an idea that connects city mobility in one system.</FilmSubtitle>
    </motion.section>
  );
}
