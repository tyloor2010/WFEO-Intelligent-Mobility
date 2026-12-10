import { motion } from 'framer-motion';
import { ArabicSubtitle, EASE, FilmScreen, Locator, SourceTag } from '../FilmElements';

const priorities = ['LOWER CARBON', 'FASTER', 'LOWER COST'];

export function Scene3() {
  return (
    <motion.section
      className="film-scene"
      style={{ background: '#272923' }}
      initial={{ opacity: 0, clipPath: 'circle(5% at 8% 79%)', scale: 1.04 }}
      animate={{ opacity: 1, clipPath: 'circle(140% at 8% 79%)', scale: 1 }}
      exit={{ opacity: 0, x: -70, scale: .96 }}
      transition={{ duration: .52, ease: EASE }}
    >
      <motion.div
        className="absolute inset-0"
        initial={{ scale: 1, opacity: 1 }}
        animate={{ scale: [1, 1, 1.09], opacity: [1, 1, 0] }}
        transition={{ duration: .7, delay: 3.55, times: [0, .32, 1], ease: EASE }}
      >
        <FilmScreen
          image="journey"
          className="left-[6%] top-[12%] h-[77%] w-[72%]"
          style={{ border: '1px solid rgba(241,240,233,.25)' }}
        />
      </motion.div>
      <motion.div
        className="film-scrim left-[6%] top-[12%] h-[77%] w-[72%]"
        initial={{ opacity: .25 }}
        animate={{ opacity: [.25, .25, 0] }}
        transition={{ duration: .55, delay: 3.7, times: [0, .25, 1], ease: EASE }}
      />
      <motion.div className="film-kicker absolute right-[7%] top-[21%]" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .3 }}>
        02 / journey planner
      </motion.div>
      {priorities.map((word, index) => (
        <motion.div
          key={word}
          className="film-label absolute right-[6%] z-10 w-[22%] text-[#eeeae0]"
          style={{ top: `${35 + index * 13}%` }}
          initial={{ opacity: 0, x: 28, scale: .92 }}
          animate={{ opacity: [0, 1, 1, 0], x: [28, 0, 0, -8], scale: [.92, 1, 1, .98] }}
          transition={{ duration: 1.6, delay: .62 + index * 1.05, times: [0, .18, .82, 1], ease: EASE }}
        >
          <span className="mr-[1vmin] text-[#e86a4f]">0{index + 1}</span>{word}
        </motion.div>
      ))}
      <motion.svg className="absolute inset-0 h-full w-full" viewBox="0 0 1920 1080" aria-hidden="true">
        <motion.path
          d="M120 800 C350 740 465 850 670 740 S1080 655 1370 760 S1680 790 1815 600"
          fill="none"
          stroke="#e86a4f"
          strokeWidth="5"
          strokeDasharray="1950"
          initial={{ strokeDashoffset: 1950 }}
          animate={{ strokeDashoffset: 0 }}
          transition={{ duration: 1.35, delay: .18, ease: 'easeInOut' }}
        />
      </motion.svg>
      <motion.div
        className="film-tag absolute bottom-[17%] right-[6%] z-10 max-w-[27%] text-center"
        initial={{ opacity: 0, scale: .92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 2.75, duration: .35 }}
      >
        DEMO ASSUMPTIONS · NOT LOCAL MEASUREMENTS
      </motion.div>
      <motion.div
        className="absolute right-[10%] top-[48%] z-20"
        initial={{ scale: .28, opacity: 0 }}
        animate={{ scale: [.28, 1, 1, 2.15], opacity: [0, 1, 1, 0] }}
        transition={{ duration: 4.25, times: [0, .12, .82, 1], ease: EASE }}
      >
        <Locator />
      </motion.div>
      <SourceTag>ACTUAL WEBSITE VIEW · /PROTOTYPE/JOURNEY-PLANNER</SourceTag>
      <ArabicSubtitle>مخطط الرحلات بيقارن بين خيارات مختلفة، بافتراضات واضحة.</ArabicSubtitle>
    </motion.section>
  );
}
