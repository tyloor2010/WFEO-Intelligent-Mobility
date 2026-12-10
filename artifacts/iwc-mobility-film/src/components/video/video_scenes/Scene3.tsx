import { motion } from 'framer-motion';
import { ArabicSubtitle, EASE, FilmScreen, GuideCharacter, Locator, SourceTag } from '../FilmElements';

const priorities = ['LOWER CARBON', 'FASTER', 'LOWER COST'];

export function Scene3() {
  return (
    <motion.section
      className="film-scene"
      style={{ background: '#0b2224' }}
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
          className="left-[10%] top-[12%] h-[77%] w-[62%]"
        />
      </motion.div>
      <motion.div
        className="film-scrim left-[10%] top-[12%] h-[77%] w-[62%]"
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
          <span className="mr-[1vmin] text-[#8cff4f]">0{index + 1}</span>{word}
        </motion.div>
      ))}
      <motion.svg className="absolute inset-0 h-full w-full" viewBox="0 0 1920 1080" aria-hidden="true">
        <motion.path
          d="M120 800 H350 V740 H465 V850 H670 V740 H880 V680 H1080 V655 H1220 V760 H1370 V820 H1540 V790 H1680 V700 H1815 V600"
          fill="none"
          stroke="#8cff4f"
          strokeWidth="9"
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
      <GuideCharacter className="left-[1.2%] bottom-[15%]" />
      <SourceTag>ACTUAL WEBSITE VIEW · /PROTOTYPE/JOURNEY-PLANNER</SourceTag>
      <ArabicSubtitle>مخطط الرحلات بيقارن بين خيارات مختلفة، بافتراضات واضحة.</ArabicSubtitle>
    </motion.section>
  );
}
