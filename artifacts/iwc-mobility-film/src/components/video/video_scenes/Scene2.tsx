import { motion } from 'framer-motion';
import { ArabicSubtitle, EASE, FilmScreen, Locator, SourceTag } from '../FilmElements';

export function Scene2() {
  return (
    <motion.section
      className="film-scene"
      style={{ background: '#22241f' }}
      initial={{ opacity: 0, x: 54, clipPath: 'inset(0 0 0 9%)' }}
      animate={{ opacity: 1, x: 0, clipPath: 'inset(0 0 0 0)' }}
      exit={{ opacity: 0, scale: 1.1, rotate: -1.2 }}
      transition={{ duration: 0.5, ease: EASE }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_58%_52%,rgba(232,106,79,.12),transparent_38%)]" />
      <motion.div
        className="absolute inset-0"
        initial={{ scale: 1, opacity: 1 }}
        animate={{ scale: [1, 1, 0.92], opacity: [1, 1, 0], rotateY: [0, 0, -6] }}
        transition={{ duration: 0.9, delay: 3.3, times: [0, 0.55, 1], ease: EASE }}
      >
        <FilmScreen
          image="home"
          className="left-[11%] top-[13%] h-[71%] w-[77%]"
          style={{ border: '1px solid rgba(243,241,233,.22)', transform: 'perspective(1600px) rotateY(-3deg)' }}
        />
      </motion.div>
      <motion.div
        className="film-kicker absolute left-[5%] top-[9%] z-10"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.32, duration: 0.35 }}
      >
        The shared view
      </motion.div>
      <motion.h2
        className="film-headline absolute left-[6%] top-[34%] z-10 max-w-[43%] text-[8.2vmin]"
        initial={{ opacity: 0, clipPath: 'inset(0 100% 0 0)' }}
        animate={{ opacity: 1, clipPath: 'inset(0 0 0 0)' }}
        transition={{ delay: 0.58, duration: 0.62, ease: EASE }}
      >
        ONE MOBILITY<br /><span className="text-[#e86a4f]">SYSTEM.</span>
      </motion.h2>
      <motion.div
        className="absolute bottom-[17%] left-[7%] z-10 flex items-center gap-[2vmin] text-[2.2vmin] text-[#e2dfd6]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.65, duration: 0.4 }}
      >
        <span>Journeys</span><i className="film-rule" /><span>roads</span><i className="film-rule" /><span>people</span>
      </motion.div>
      <motion.div
        className="absolute right-[10%] top-[48%]"
        initial={{ scale: .3, opacity: 0 }}
        animate={{ scale: [.3, 1, 1, 2.2], opacity: [0, 1, 1, 0] }}
        transition={{ duration: 4.25, times: [0, .12, .82, 1], ease: EASE }}
      >
        <Locator />
      </motion.div>
      <motion.div className="film-line left-[45%] top-[53%] w-[31%]" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 1.15, duration: .65, ease: 'easeInOut' }} />
      <motion.div className="film-tag absolute right-[6%] top-[8%] z-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .25 }}>
        01 / overview
      </motion.div>
      <SourceTag>WFEO INTELLIGENT MOBILITY · WEBSITE CAPTURE</SourceTag>
      <ArabicSubtitle>الفكرة إن الرحلة، الطريق، والسلامة يبقوا شايفين نفس الصورة.</ArabicSubtitle>
    </motion.section>
  );
}
