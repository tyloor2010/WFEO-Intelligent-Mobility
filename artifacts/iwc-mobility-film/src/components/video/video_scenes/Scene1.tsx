import { motion } from 'framer-motion';
import { ArabicSubtitle, EASE, Locator } from '../FilmElements';

export function Scene1() {
  return (
    <motion.section
      className="film-scene"
      style={{ background: '#171916' }}
      initial={{ opacity: 0, clipPath: 'inset(0 100% 0 0)' }}
      animate={{ opacity: 1, clipPath: 'inset(0 0% 0 0)' }}
      exit={{ opacity: 0, scale: 1.08, filter: 'blur(8px)' }}
      transition={{ duration: 0.34, ease: EASE }}
    >
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1920 1080" aria-hidden="true">
        <g fill="none" stroke="#b9baaf" strokeOpacity=".09" strokeWidth="2">
          <path d="M-80 730 C220 660 300 840 595 748 S920 505 1190 630 1530 840 1990 614" />
          <path d="M-80 785 C220 715 300 895 595 803 S920 560 1190 685 1530 895 1990 669" />
          <path d="M-30 330 C250 390 380 270 590 362 S850 600 1110 490 1480 265 1980 390" />
        </g>
        <motion.path
          d="M1230 620 C1350 620 1410 500 1530 500 S1690 610 1810 455"
          fill="none"
          stroke="#e86a4f"
          strokeWidth="4"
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
        <h1 className="film-headline text-[13vmin] leading-[.84]">MOHAMED</h1>
        <motion.div
          className="film-arabic mt-[1.4vmin] text-[3.3vmin] text-[#bcbdb2]"
          initial={{ clipPath: 'inset(0 100% 0 0)' }}
          animate={{ clipPath: 'inset(0 0 0 0)' }}
          transition={{ duration: 0.45, delay: 0.42, ease: EASE }}
          dir="rtl"
        >
          محمد
        </motion.div>
      </motion.div>
      <motion.div
        className="absolute left-[8%] top-[63%] z-10 text-[#e86a4f]"
        initial={{ opacity: 0, scale: 1.5, rotate: -6 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 280, damping: 18, delay: 0.82 }}
      >
        <span className="font-display text-[9.5vmin] font-semibold leading-none tracking-[-.09em]">IWC</span>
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
      <ArabicSubtitle>أنا محمد، من فريق IWC. بنقدّم فكرة تربط حركة المدينة في نظام واحد.</ArabicSubtitle>
    </motion.section>
  );
}
