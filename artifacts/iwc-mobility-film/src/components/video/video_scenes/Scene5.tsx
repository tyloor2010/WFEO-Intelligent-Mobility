import { motion } from 'framer-motion';
import { ArabicSubtitle, EASE, FilmScreen, GuideCharacter, Locator, SourceTag } from '../FilmElements';

export function Scene5() {
  return (
    <motion.section
      className="film-scene"
      style={{ background: '#0a2524' }}
      initial={{ opacity: 0, scale: 1.07, clipPath: 'inset(0 0 0 22%)' }}
      animate={{ opacity: 1, scale: 1, clipPath: 'inset(0 0 0 0)' }}
      exit={{ opacity: 0, scale: .91 }}
      transition={{ duration: .5, ease: EASE }}
    >
      <motion.div
        className="absolute left-[6%] top-[18%] z-10 font-display text-[4.5vmin] font-medium tracking-[0] text-[#8cff4f]"
        initial={{ opacity: 0, x: -18 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: .24, duration: .35 }}
      >
        FLEET OPTIONS
      </motion.div>
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 1, scale: 1 }}
        animate={{ opacity: [1, 1, 0], scale: [1, 1, .95], x: [0, 0, -30] }}
        transition={{ duration: .7, delay: 3.35, times: [0, .3, 1], ease: EASE }}
      >
        <FilmScreen
          image="fleet"
          className="left-[12%] top-[29%] h-[53%] w-[52%]"
        />
      </motion.div>
      <motion.div
        className="absolute right-[5%] top-[24%] z-10 font-display text-[3.4vmin] tracking-[0] text-[#8cff4f]"
        initial={{ opacity: 0, x: 18 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 1.38, duration: .35 }}
      >
        ROAD REPORTS
      </motion.div>
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 1, scale: 1 }}
        animate={{ opacity: [1, 1, 0], scale: [1, 1, .96], x: [0, 0, 30] }}
        transition={{ duration: .7, delay: 3.35, times: [0, .3, 1], ease: EASE }}
      >
        <FilmScreen
          image="road-conditions"
          className="right-[5%] top-[34%] h-[45%] w-[39%]"
        />
      </motion.div>
      <motion.div
        className="film-tag absolute bottom-[11%] right-[5%] z-10"
        initial={{ opacity: 0, scale: .9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 2.45, duration: .32 }}
      >
        UNVERIFIED UNTIL REVIEW
      </motion.div>
      <motion.div
        className="absolute right-[10%] top-[12%] z-10"
        initial={{ scale: .3, opacity: 0 }}
        animate={{ scale: [.3, 1, 1, 2.3], opacity: [0, 1, 1, 0] }}
        transition={{ duration: 4.1, times: [0, .12, .82, 1], ease: EASE }}
      >
        <Locator />
      </motion.div>
      <motion.div className="film-line left-[60%] top-[59%] z-10 w-[17%]" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 1.75, duration: .5 }} />
      <GuideCharacter className="left-[1.2%] bottom-[15%]" />
      <SourceTag>ACTUAL WEBSITE VIEWS · FLEET + ROAD CONDITIONS</SourceTag>
      <ArabicSubtitle>وتقارير الطريق والأسطول بتفضل واضحة لحد ما إنسان يراجعها.</ArabicSubtitle>
    </motion.section>
  );
}
