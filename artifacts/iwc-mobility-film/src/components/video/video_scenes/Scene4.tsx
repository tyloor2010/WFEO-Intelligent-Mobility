import { motion } from 'framer-motion';
import { ArabicSubtitle, EASE, FilmScreen, Locator, SourceTag } from '../FilmElements';

export function Scene4() {
  return (
    <motion.section
      className="film-scene"
      style={{ background: '#1d201c' }}
      initial={{ opacity: 0, clipPath: 'inset(0 100% 0 0)' }}
      animate={{ opacity: 1, clipPath: 'inset(0 0 0 0)' }}
      exit={{ opacity: 0, rotateY: 8, scale: .96 }}
      transition={{ duration: .45, ease: EASE }}
    >
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 1, scale: 1 }}
        animate={{ opacity: [1, 1, 0], scale: [1, 1, .94], x: [0, 0, -28] }}
        transition={{ duration: .72, delay: 3.58, times: [0, .3, 1], ease: EASE }}
      >
        <FilmScreen
          image="traffic"
          className="left-[4%] top-[14%] h-[70%] w-[59%]"
          style={{ border: '1px solid rgba(241,240,233,.2)' }}
        />
      </motion.div>
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 1, scale: 1 }}
        animate={{ opacity: [1, 1, 0], scale: [1, 1, .96], x: [0, 0, 28], rotateY: [0, 0, -5] }}
        transition={{ duration: .72, delay: 3.58, times: [0, .3, 1], ease: EASE }}
      >
        <FilmScreen
          image="incidents"
          className="right-[4%] top-[22%] h-[61%] w-[44%]"
          style={{ border: '1px solid rgba(232,106,79,.5)', transform: 'perspective(1200px) rotateY(-4deg)' }}
        />
      </motion.div>
      <motion.div className="film-tag absolute left-[7%] top-[9%] z-10" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .2 }}>
        TRAFFIC SCENARIOS
      </motion.div>
      <motion.div className="film-tag absolute right-[8%] top-[16%] z-10" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.55, duration: .35 }}>
        INCIDENT REVIEW
      </motion.div>
      <motion.div
        className="absolute left-[57%] top-[43%] z-20"
        initial={{ scale: .24, opacity: 0 }}
        animate={{ scale: [.24, 1, 1, 2.4], opacity: [0, 1, 1, 0] }}
        transition={{ duration: 4.3, times: [0, .14, .83, 1], ease: EASE }}
      >
        <Locator />
      </motion.div>
      <motion.div className="film-line left-[57%] top-[47%] z-10 w-[21%]" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 1.3, duration: .45 }} />
      <motion.div
        className="absolute bottom-[12%] left-[14%] right-[14%] z-10 text-center font-mono text-[1.65vmin] tracking-[.1em] text-[#f1d4cb]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.15, duration: .3 }}
      >
        SUGGESTIONS FOR HUMAN REVIEW · NO LIVE SIGNAL CONTROL
      </motion.div>
      <SourceTag>ACTUAL WEBSITE VIEWS · TRAFFIC + INCIDENT REVIEW</SourceTag>
      <ArabicSubtitle>والحركة والحوادث هنا سيناريوهات للمراجعة، مش تحكم مباشر في الشارع.</ArabicSubtitle>
    </motion.section>
  );
}
